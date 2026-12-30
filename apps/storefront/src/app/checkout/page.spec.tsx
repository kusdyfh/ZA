import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DEFAULT_HOMEPAGE_TEXTS } from '@za/shared';
import type * as ZaUi from '@za/ui';
import CheckoutPage from './page';
import { useCustomerAuth } from '@/lib/auth/auth-context';
import { saveGreetingCardMessage } from '@/lib/cart/greeting-card-message';
import { useCartToken } from '@/lib/cart/use-cart-token';
import { useCartQuery } from '@/features/cart/api';
import { useAddressesQuery } from '@/features/addresses/api';
import { usePlaceOrderMutation } from '@/features/orders/api';
import { useAutoShippingMethod } from '@/features/shipping/api';

const pushMock = jest.fn();
const replaceMock = jest.fn();
const showToastMock = jest.fn();
const refreshCustomerMock = jest.fn().mockResolvedValue(undefined);

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock, replace: replaceMock }),
}));

jest.mock('@za/ui', () => {
  const actual = jest.requireActual<typeof ZaUi>('@za/ui');
  return { ...actual, useToast: () => ({ showToast: showToastMock }) };
});

jest.mock('@/lib/auth/auth-context', () => ({ useCustomerAuth: jest.fn() }));
jest.mock('@/lib/cart/use-cart-token', () => ({ useCartToken: jest.fn() }));
jest.mock('@/features/cart/api', () => ({ useCartQuery: jest.fn() }));
jest.mock('@/features/addresses/api', () => ({ useAddressesQuery: jest.fn() }));
jest.mock('@/features/orders/api', () => ({
  usePlaceOrderMutation: jest.fn(),
}));
jest.mock('@/features/cms/homepage-texts', () => ({
  useHomepageTexts: () => DEFAULT_HOMEPAGE_TEXTS,
}));
jest.mock('@/features/shipping/api', () => ({
  useAutoShippingMethod: jest.fn(),
}));

const useCustomerAuthMock = useCustomerAuth as jest.Mock;
const useCartTokenMock = useCartToken as jest.Mock;
const useCartQueryMock = useCartQuery as jest.Mock;
const useAddressesQueryMock = useAddressesQuery as jest.Mock;
const usePlaceOrderMutationMock = usePlaceOrderMutation as jest.Mock;
const useAutoShippingMethodMock = useAutoShippingMethod as jest.Mock;

const CART = {
  items: [
    {
      variantId: 'v1',
      productName: 'Scrub Top',
      quantity: 2,
      lineTotal: 90000,
    },
  ],
  subtotal: 90000,
  currencyCode: 'IQD',
};

const CUSTOMER = {
  id: 'customer-1',
  email: 'dana@example.com',
  firstName: 'Dana',
  lastName: 'Ali',
  phone: '+9647700000000',
  marketingOptIn: false,
  cartToken: 'customer-cart',
};

const SAVED_BASRA = {
  id: 'addr-1',
  fullName: 'Dana Ali',
  phone: '+9647700000000',
  line1: 'Al-Ashar Street 12',
  line2: null,
  city: 'Basra',
  governorate: 'Basra',
  country: 'Iraq',
  isDefault: true,
  createdAt: '',
  updatedAt: '',
};

function signedIn(customer = CUSTOMER) {
  useCustomerAuthMock.mockReturnValue({
    customer,
    isInitializing: false,
    refreshCustomer: refreshCustomerMock,
  });
}

describe('CheckoutPage', () => {
  let placeOrder: jest.Mock;

  beforeEach(() => {
    pushMock.mockClear();
    replaceMock.mockClear();
    showToastMock.mockClear();
    refreshCustomerMock.mockClear();
    signedIn();
    useCartTokenMock.mockReturnValue('customer-cart');
    useCartQueryMock.mockReturnValue({ data: CART, isLoading: false });
    useAddressesQueryMock.mockReturnValue({ data: [], isSuccess: true });
    useAutoShippingMethodMock.mockReturnValue({
      method: { id: 'method-1' },
      quote: { fee: 5000 },
      isChecking: false,
      isUnavailable: false,
    });
    placeOrder = jest.fn().mockResolvedValue({ id: 'order-1' });
    usePlaceOrderMutationMock.mockReturnValue({
      mutateAsync: placeOrder,
      isPending: false,
    });
  });

  /** What the n-th placed order sent. */
  const sent = (n: number) =>
    (placeOrder.mock.calls[n] as [Record<string, unknown>])[0];

  /** Presses "Place order" once it is enabled (it waits while the delivery fee is worked out). */
  async function placeOrderWhenReady(user: ReturnType<typeof userEvent.setup>) {
    const button = screen.getByRole('button', { name: 'Place order' });
    await waitFor(() => expect(button).toBeEnabled());
    await user.click(button);
  }

  async function fillNewAddress(user: ReturnType<typeof userEvent.setup>) {
    await user.type(
      screen.getByLabelText('Address line 1'),
      'Al-Rasheed Street 123',
    );
    await user.selectOptions(screen.getByLabelText('Governorate'), 'Basra');
    await user.selectOptions(screen.getByLabelText('City'), 'Basra');
  }

  it('sends a signed-out visitor to sign in, to come back to their cart', () => {
    useCustomerAuthMock.mockReturnValue({
      customer: null,
      isInitializing: false,
      refreshCustomer: jest.fn(),
    });
    render(<CheckoutPage />);

    expect(replaceMock).toHaveBeenCalledWith(
      '/login?redirect=%2Fcart&reason=checkout',
    );
    expect(
      screen.queryByRole('button', { name: 'Place order' }),
    ).not.toBeInTheDocument();
  });

  it('waits for the sign-in check instead of redirecting a customer who is still loading', () => {
    useCustomerAuthMock.mockReturnValue({
      customer: null,
      isInitializing: true,
      refreshCustomer: jest.fn(),
    });
    render(<CheckoutPage />);
    expect(replaceMock).not.toHaveBeenCalled();
  });

  it('fills in the account phone and name, and places the order', async () => {
    const user = userEvent.setup();
    render(<CheckoutPage />);

    const [contactPhone, deliveryPhone] = screen.getAllByLabelText('Phone');
    expect(contactPhone).toHaveValue('+9647700000000');
    expect(deliveryPhone).toHaveValue('+9647700000000');
    expect(
      screen.queryByRole('button', { name: /send code/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByLabelText(/make this my account phone/i),
    ).not.toBeInTheDocument();

    await fillNewAddress(user);
    await placeOrderWhenReady(user);

    await waitFor(() => expect(placeOrder).toHaveBeenCalledTimes(1));
    expect(sent(0)).toMatchObject({
      customerName: 'Dana Ali',
      customerPhone: '+9647700000000',
      shippingGovernorate: 'Basra',
      shippingCity: 'Basra',
      paymentMethod: 'COD',
      addressId: undefined,
      savePhoneToAccount: false,
    });
    expect(sent(0)).not.toHaveProperty('guestToken');
    // The card says what the store wrote, and there is nothing to say about it.
    expect(sent(0).greetingCardMessage).toBeUndefined();
    expect(screen.queryByText(/greeting card/i)).not.toBeInTheDocument();
    expect(pushMock).toHaveBeenCalledWith('/checkout/confirmation/order-1');
  });

  it('sends what she wrote for the greeting card along, once', async () => {
    act(() => saveGreetingCardMessage('مبروك التخرج'));
    const user = userEvent.setup();
    render(<CheckoutPage />);
    expect(screen.getByText('مبروك التخرج')).toBeInTheDocument();

    await fillNewAddress(user);
    placeOrder.mockRejectedValueOnce(new Error('offline'));
    await placeOrderWhenReady(user);
    await waitFor(() => expect(showToastMock).toHaveBeenCalled());
    // Still hers after an order that didn't go through.
    expect(screen.getByText('مبروك التخرج')).toBeInTheDocument();

    await placeOrderWhenReady(user);
    await waitFor(() => expect(pushMock).toHaveBeenCalled());
    expect(sent(1).greetingCardMessage).toBe('مبروك التخرج');
    expect(screen.queryByText('مبروك التخرج')).not.toBeInTheDocument();
  });

  it('starts from the default saved address and sends its id so it is updated, not duplicated', async () => {
    useAddressesQueryMock.mockReturnValue({
      data: [SAVED_BASRA],
      isSuccess: true,
    });
    const user = userEvent.setup();
    render(<CheckoutPage />);

    await waitFor(() =>
      expect(screen.getByLabelText('Address line 1')).toHaveValue(
        'Al-Ashar Street 12',
      ),
    );
    expect(screen.getByLabelText('Governorate')).toHaveValue('Basra');
    expect(
      screen.getByText(
        'Changes here also update this saved address for your next order.',
      ),
    ).toBeInTheDocument();

    await user.clear(screen.getByLabelText('Address line 1'));
    await user.type(
      screen.getByLabelText('Address line 1'),
      'Al-Ashar Street 40',
    );
    await placeOrderWhenReady(user);

    await waitFor(() => expect(placeOrder).toHaveBeenCalledTimes(1));
    expect(sent(0)).toMatchObject({
      addressId: 'addr-1',
      shippingLine1: 'Al-Ashar Street 40',
    });
  });

  it('uses a changed phone for this order only, unless the customer chooses to save it', async () => {
    useAddressesQueryMock.mockReturnValue({
      data: [SAVED_BASRA],
      isSuccess: true,
    });
    const user = userEvent.setup();
    render(<CheckoutPage />);
    const [contactPhone] = screen.getAllByLabelText('Phone');

    await user.clear(contactPhone!);
    await user.type(contactPhone!, '07809998877');
    const saveBox = screen.getByLabelText(
      'Also make this my account phone number',
    );
    expect(saveBox).not.toBeChecked();

    await placeOrderWhenReady(user);
    await waitFor(() => expect(placeOrder).toHaveBeenCalledTimes(1));
    expect(sent(0)).toMatchObject({
      customerPhone: '07809998877',
      savePhoneToAccount: false,
    });
    expect(refreshCustomerMock).not.toHaveBeenCalled();

    await user.click(saveBox);
    await placeOrderWhenReady(user);
    await waitFor(() => expect(placeOrder).toHaveBeenCalledTimes(2));
    expect(sent(1)).toMatchObject({ savePhoneToAccount: true });
    await waitFor(() => expect(refreshCustomerMock).toHaveBeenCalled());
  });

  it('rejects a phone that is not an Iraqi mobile number', async () => {
    const user = userEvent.setup();
    render(<CheckoutPage />);
    const [contactPhone] = screen.getAllByLabelText('Phone');
    await user.clear(contactPhone!);
    await user.type(contactPhone!, '12345');
    await fillNewAddress(user);
    await placeOrderWhenReady(user);

    expect(
      await screen.findByText('Enter an Iraqi mobile number, e.g. 07701234567'),
    ).toBeInTheDocument();
    expect(placeOrder).not.toHaveBeenCalled();
  });

  it('places the order straight away — no phone or WhatsApp code step', async () => {
    const user = userEvent.setup();
    render(<CheckoutPage />);

    expect(
      screen.queryByRole('button', { name: /send code/i }),
    ).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/whatsapp code/i)).not.toBeInTheDocument();

    await fillNewAddress(user);
    await placeOrderWhenReady(user);

    await waitFor(() => expect(placeOrder).toHaveBeenCalledTimes(1));
    expect(sent(0)).toEqual(
      expect.objectContaining({ customerPhone: '+9647700000000' }),
    );
  });

  it('keeps "Place order" disabled while the delivery fee is still being worked out', async () => {
    useAddressesQueryMock.mockReturnValue({
      data: [SAVED_BASRA],
      isSuccess: true,
    });
    useAutoShippingMethodMock.mockReturnValue({
      method: null,
      quote: null,
      isChecking: true,
      isUnavailable: false,
    });
    const { rerender } = render(<CheckoutPage />);

    await waitFor(() =>
      expect(screen.getByLabelText('Governorate')).toHaveValue('Basra'),
    );
    expect(screen.getByRole('button', { name: 'Place order' })).toBeDisabled();

    useAutoShippingMethodMock.mockReturnValue({
      method: { id: 'method-1' },
      quote: { fee: 5000 },
      isChecking: false,
      isUnavailable: false,
    });
    rerender(<CheckoutPage />);
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Place order' })).toBeEnabled(),
    );
  });

  it('drops the delivery error once the governorate is priced, after an early "Place order"', async () => {
    // Like the real hook: no delivery method until a governorate is chosen and priced.
    useAutoShippingMethodMock.mockImplementation((governorate: string) =>
      governorate
        ? {
            method: { id: 'method-1' },
            quote: { fee: 5000 },
            isChecking: false,
            isUnavailable: false,
          }
        : {
            method: null,
            quote: null,
            isChecking: false,
            isUnavailable: false,
          },
    );
    const user = userEvent.setup();
    render(<CheckoutPage />);

    await placeOrderWhenReady(user);
    expect(
      await screen.findByText('Governorate is required'),
    ).toBeInTheDocument();
    expect(placeOrder).not.toHaveBeenCalled();

    await fillNewAddress(user);
    await waitFor(() =>
      expect(
        screen.queryByText(/couldn't confirm delivery to this governorate/),
      ).not.toBeInTheDocument(),
    );

    await placeOrderWhenReady(user);
    await waitFor(() => expect(placeOrder).toHaveBeenCalledTimes(1));
    expect(sent(0)).toMatchObject({
      shippingGovernorate: 'Basra',
      shippingMethodId: 'method-1',
    });
  });

  it('takes a discount off before the delivery is priced and added', () => {
    useCartQueryMock.mockReturnValue({
      data: {
        ...CART,
        items: [
          { ...CART.items[0], lineTotal: 60000, quantity: 1, discount: 0 },
          {
            variantId: 'v2',
            productName: 'Doll',
            quantity: 1,
            lineTotal: 25000,
            discount: 5000,
          },
        ],
        subtotal: 85000,
        discountTotal: 5000,
        total: 80000,
      },
      isLoading: false,
    });
    render(<CheckoutPage />);

    const amountOf = (label: string) =>
      screen
        .getByText(label)
        .parentElement!.textContent.replace(label, '')
        .replace(/\u00a0/g, ' ');
    expect(amountOf('Subtotal')).toBe('IQD 85,000');
    expect(amountOf('Discount')).toBe('−IQD 5,000');
    expect(amountOf('Total')).toBe('IQD 85,000');
    expect(screen.getByText('Doll × 1').closest('.flex')).toHaveTextContent(
      /IQD 25,000IQD 20,000$/,
    );
    expect(useAutoShippingMethodMock).toHaveBeenCalledWith('', 80000);
  });

  it('names the color and size of each line in the order summary', () => {
    const [item] = CART.items;
    useCartQueryMock.mockReturnValue({
      data: {
        ...CART,
        items: [
          {
            ...item,
            colorName: 'نيلي',
            colorHex: '#121759',
            sizeLabel: 'L',
          },
          { ...item, variantId: 'v2', productName: 'Tote bag' },
        ],
      },
      isLoading: false,
    });
    render(<CheckoutPage />);

    expect(screen.getByText('Scrub Top × 2').parentElement).toHaveTextContent(
      /^Scrub Top × 2\s*نيلي\s*·\s*L$/,
    );
    // One without a color or size has nothing under its name.
    expect(screen.getByText('Tote bag × 2').parentElement).toHaveTextContent(
      /^Tote bag × 2$/,
    );
  });

  it('offers Cash on Delivery only', () => {
    render(<CheckoutPage />);
    expect(screen.getByLabelText('Cash on Delivery')).toBeChecked();
    expect(screen.getByLabelText(/Pay by card/)).toBeDisabled();
  });
});
