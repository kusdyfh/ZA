import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type * as ZaUi from '@za/ui';
import CheckoutPage from './page';
import { useCustomerAuth } from '@/lib/auth/auth-context';
import { useCartToken } from '@/lib/cart/use-cart-token';
import { useCartQuery } from '@/features/cart/api';
import { useAddressesQuery } from '@/features/addresses/api';
import {
  useCheckoutSettingsQuery,
  useConfirmPhoneVerificationMutation,
  usePlaceOrderMutation,
  useRequestPhoneVerificationMutation,
} from '@/features/orders/api';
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
  useCheckoutSettingsQuery: jest.fn(),
  useRequestPhoneVerificationMutation: jest.fn(),
  useConfirmPhoneVerificationMutation: jest.fn(),
}));
jest.mock('@/features/shipping/api', () => ({ useAutoShippingMethod: jest.fn() }));

const useCustomerAuthMock = useCustomerAuth as jest.Mock;
const useCartTokenMock = useCartToken as jest.Mock;
const useCartQueryMock = useCartQuery as jest.Mock;
const useAddressesQueryMock = useAddressesQuery as jest.Mock;
const usePlaceOrderMutationMock = usePlaceOrderMutation as jest.Mock;
const useCheckoutSettingsQueryMock = useCheckoutSettingsQuery as jest.Mock;
const useRequestPhoneVerificationMutationMock = useRequestPhoneVerificationMutation as jest.Mock;
const useConfirmPhoneVerificationMutationMock = useConfirmPhoneVerificationMutation as jest.Mock;
const useAutoShippingMethodMock = useAutoShippingMethod as jest.Mock;

const CART = {
  items: [{ variantId: 'v1', productName: 'Scrub Top', quantity: 2, lineTotal: 90000 }],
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
  useCustomerAuthMock.mockReturnValue({ customer, isInitializing: false, refreshCustomer: refreshCustomerMock });
}

describe('CheckoutPage', () => {
  let placeOrder: jest.Mock;
  let requestCode: jest.Mock;
  let confirmCode: jest.Mock;

  beforeEach(() => {
    pushMock.mockClear();
    replaceMock.mockClear();
    showToastMock.mockClear();
    refreshCustomerMock.mockClear();
    signedIn();
    useCartTokenMock.mockReturnValue('customer-cart');
    useCartQueryMock.mockReturnValue({ data: CART, isLoading: false });
    useAddressesQueryMock.mockReturnValue({ data: [], isSuccess: true });
    useCheckoutSettingsQueryMock.mockReturnValue({ data: { phoneVerificationRequired: false } });
    useAutoShippingMethodMock.mockReturnValue({
      method: { id: 'method-1' },
      quote: { fee: 5000 },
      isChecking: false,
      isUnavailable: false,
    });
    placeOrder = jest.fn().mockResolvedValue({ id: 'order-1' });
    requestCode = jest.fn().mockResolvedValue({ phone: '+9647700000000', expiresInSeconds: 600 });
    confirmCode = jest.fn().mockResolvedValue({ phone: '+9647700000000', verified: true });
    usePlaceOrderMutationMock.mockReturnValue({ mutateAsync: placeOrder, isPending: false });
    useRequestPhoneVerificationMutationMock.mockReturnValue({ mutateAsync: requestCode, isPending: false });
    useConfirmPhoneVerificationMutationMock.mockReturnValue({ mutateAsync: confirmCode, isPending: false });
  });

  /** What the n-th placed order sent. */
  const sent = (n: number) => (placeOrder.mock.calls[n] as [Record<string, unknown>])[0];

  /** Presses "Place order" once it is enabled (it waits while the delivery fee is worked out). */
  async function placeOrderWhenReady(user: ReturnType<typeof userEvent.setup>) {
    const button = screen.getByRole('button', { name: 'Place order' });
    await waitFor(() => expect(button).toBeEnabled());
    await user.click(button);
  }

  async function fillNewAddress(user: ReturnType<typeof userEvent.setup>) {
    await user.type(screen.getByLabelText('Address line 1'), 'Al-Rasheed Street 123');
    await user.selectOptions(screen.getByLabelText('Governorate'), 'Basra');
    await user.selectOptions(screen.getByLabelText('City'), 'Basra');
  }

  it('sends a signed-out visitor to sign in, to come back to their cart', () => {
    useCustomerAuthMock.mockReturnValue({ customer: null, isInitializing: false, refreshCustomer: jest.fn() });
    render(<CheckoutPage />);

    expect(replaceMock).toHaveBeenCalledWith('/login?redirect=%2Fcart&reason=checkout');
    expect(screen.queryByRole('button', { name: 'Place order' })).not.toBeInTheDocument();
  });

  it('waits for the sign-in check instead of redirecting a customer who is still loading', () => {
    useCustomerAuthMock.mockReturnValue({ customer: null, isInitializing: true, refreshCustomer: jest.fn() });
    render(<CheckoutPage />);
    expect(replaceMock).not.toHaveBeenCalled();
  });

  it("fills in the account phone and name, and places the order without a code while verification is off", async () => {
    const user = userEvent.setup();
    render(<CheckoutPage />);

    const [contactPhone, deliveryPhone] = screen.getAllByLabelText('Phone');
    expect(contactPhone).toHaveValue('+9647700000000');
    expect(deliveryPhone).toHaveValue('+9647700000000');
    expect(screen.queryByRole('button', { name: /send code/i })).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/make this my account phone/i)).not.toBeInTheDocument();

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
    expect(pushMock).toHaveBeenCalledWith('/checkout/confirmation/order-1');
  });

  it('starts from the default saved address and sends its id so it is updated, not duplicated', async () => {
    useAddressesQueryMock.mockReturnValue({ data: [SAVED_BASRA], isSuccess: true });
    const user = userEvent.setup();
    render(<CheckoutPage />);

    await waitFor(() => expect(screen.getByLabelText('Address line 1')).toHaveValue('Al-Ashar Street 12'));
    expect(screen.getByLabelText('Governorate')).toHaveValue('Basra');
    expect(screen.getByText('Changes here also update this saved address for your next order.')).toBeInTheDocument();

    await user.clear(screen.getByLabelText('Address line 1'));
    await user.type(screen.getByLabelText('Address line 1'), 'Al-Ashar Street 40');
    await placeOrderWhenReady(user);

    await waitFor(() => expect(placeOrder).toHaveBeenCalledTimes(1));
    expect(sent(0)).toMatchObject({ addressId: 'addr-1', shippingLine1: 'Al-Ashar Street 40' });
  });

  it('uses a changed phone for this order only, unless the customer chooses to save it', async () => {
    useAddressesQueryMock.mockReturnValue({ data: [SAVED_BASRA], isSuccess: true });
    const user = userEvent.setup();
    render(<CheckoutPage />);
    const [contactPhone] = screen.getAllByLabelText('Phone');

    await user.clear(contactPhone!);
    await user.type(contactPhone!, '07809998877');
    const saveBox = screen.getByLabelText('Also make this my account phone number');
    expect(saveBox).not.toBeChecked();

    await placeOrderWhenReady(user);
    await waitFor(() => expect(placeOrder).toHaveBeenCalledTimes(1));
    expect(sent(0)).toMatchObject({ customerPhone: '07809998877', savePhoneToAccount: false });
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

    expect(await screen.findByText('Enter an Iraqi mobile number, e.g. 07701234567')).toBeInTheDocument();
    expect(placeOrder).not.toHaveBeenCalled();
  });

  it('blocks placing the order until the phone is verified while verification is on', async () => {
    useCheckoutSettingsQueryMock.mockReturnValue({ data: { phoneVerificationRequired: true } });
    const user = userEvent.setup();
    render(<CheckoutPage />);

    await fillNewAddress(user);
    await placeOrderWhenReady(user);
    expect(placeOrder).not.toHaveBeenCalled();
    expect(showToastMock).toHaveBeenCalledWith(expect.objectContaining({ title: 'Verify your phone number' }));

    await user.click(screen.getByRole('button', { name: 'Send code' }));
    await user.type(screen.getByLabelText('WhatsApp code'), '123456');
    await user.click(screen.getByRole('button', { name: 'Verify' }));
    await screen.findByText('✓ Verified');
    await placeOrderWhenReady(user);

    await waitFor(() => expect(placeOrder).toHaveBeenCalledTimes(1));
  });

  it('keeps "Place order" disabled while the delivery fee is still being worked out', async () => {
    useAddressesQueryMock.mockReturnValue({ data: [SAVED_BASRA], isSuccess: true });
    useAutoShippingMethodMock.mockReturnValue({ method: null, quote: null, isChecking: true, isUnavailable: false });
    const { rerender } = render(<CheckoutPage />);

    await waitFor(() => expect(screen.getByLabelText('Governorate')).toHaveValue('Basra'));
    expect(screen.getByRole('button', { name: 'Place order' })).toBeDisabled();

    useAutoShippingMethodMock.mockReturnValue({
      method: { id: 'method-1' },
      quote: { fee: 5000 },
      isChecking: false,
      isUnavailable: false,
    });
    rerender(<CheckoutPage />);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Place order' })).toBeEnabled());
  });

  it('offers Cash on Delivery only', () => {
    render(<CheckoutPage />);
    expect(screen.getByLabelText('Cash on Delivery')).toBeChecked();
    expect(screen.getByLabelText(/Pay by card/)).toBeDisabled();
  });
});
