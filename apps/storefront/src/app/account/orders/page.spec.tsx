import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import MyOrdersPage from './page';
import { useCustomerAuth } from '@/lib/auth/auth-context';
import { useCustomerOrdersQuery } from '@/features/orders/api';
import type { Order } from '@/features/orders/types';

const pushMock = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock, replace: jest.fn() }),
  usePathname: () => '/account/orders',
}));
jest.mock('@/lib/auth/auth-context', () => ({ useCustomerAuth: jest.fn() }));
jest.mock('@/features/orders/api', () => ({
  useCustomerOrdersQuery: jest.fn(),
}));

const useCustomerAuthMock = useCustomerAuth as jest.Mock;
const useCustomerOrdersQueryMock = useCustomerOrdersQuery as jest.Mock;

function order(overrides: Partial<Order>): Order {
  return {
    id: 'order-1',
    orderNumber: 'ORD-1',
    status: 'CONFIRMED',
    customerNameSnapshot: 'Dana Ali',
    customerEmailSnapshot: 'dana@example.com',
    customerPhoneSnapshot: '+9647700000000',
    shippingFullName: 'Dana Ali',
    shippingPhone: '+9647700000000',
    shippingLine1: 'Al-Ashar Street 12',
    shippingLine2: null,
    shippingCity: 'Basra',
    shippingGovernorate: 'Basra',
    shippingCountry: 'Iraq',
    subtotal: 45000,
    discountTotal: 0,
    shippingFee: 5000,
    taxTotal: 0,
    total: 50000,
    currencyCode: 'IQD',
    paymentMethod: 'COD',
    paymentStatus: 'AWAITING_COLLECTION',
    shippingMethodId: 'method-1',
    cancelReason: null,
    items: [
      {
        id: 'item-1',
        variantId: 'variant-1',
        productNameSnapshot: 'Abaya',
        skuSnapshot: 'ABAYA-M',
        unitPrice: 45000,
        quantity: 1,
        lineTotal: 45000,
      },
    ],
    statusHistory: [
      {
        id: 'h1',
        status: 'CONFIRMED',
        note: null,
        createdAt: '2026-12-08T00:48:56Z',
      },
    ],
    notes: [],
    createdAt: '2026-12-08T00:48:55Z',
    updatedAt: '2026-12-08T00:48:56Z',
    ...overrides,
  };
}

function ordersQuery(overrides: Record<string, unknown>) {
  return {
    data: undefined,
    isLoading: false,
    isError: false,
    isRefetching: false,
    refetch: jest.fn(),
    ...overrides,
  };
}

describe('MyOrdersPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useCustomerAuthMock.mockReturnValue({
      isAuthenticated: true,
      isInitializing: false,
    });
  });

  it('keeps the orders current while the page is open', () => {
    useCustomerOrdersQueryMock.mockReturnValue(ordersQuery({ data: [] }));
    render(<MyOrdersPage />);

    expect(useCustomerOrdersQueryMock).toHaveBeenCalledWith({ live: true });
  });

  it('puts orders on their way first, each with its progress, and past orders after', () => {
    useCustomerOrdersQueryMock.mockReturnValue(
      ordersQuery({
        data: [
          order({
            id: 'order-2',
            orderNumber: 'ORD-2',
            status: 'PREPARING',
            statusHistory: [
              {
                id: 'h1',
                status: 'CONFIRMED',
                note: null,
                createdAt: '2026-12-08T00:48:56Z',
              },
              {
                id: 'h2',
                status: 'PREPARING',
                note: null,
                createdAt: '2026-12-08T09:00:00Z',
              },
            ],
          }),
          order({ id: 'order-1', orderNumber: 'ORD-1', status: 'DELIVERED' }),
        ],
      }),
    );
    render(<MyOrdersPage />);

    const inProgress = screen.getByRole('region', { name: 'In progress' });
    const activeLink = within(inProgress).getByRole('link', {
      name: /Order #ORD-2/,
    });
    expect(activeLink).toHaveAttribute('href', '/account/orders/order-2');
    expect(
      within(inProgress).getByText("We're getting your items ready."),
    ).toBeInTheDocument();
    expect(
      within(inProgress).getByRole('progressbar', { name: 'Order progress' }),
    ).toHaveAttribute('aria-valuetext', 'Preparing, step 2 of 5');

    const past = screen.getByRole('region', { name: 'Past orders' });
    expect(
      within(past).getByRole('link', { name: /Order #ORD-1/ }),
    ).toHaveAttribute('href', '/account/orders/order-1');
    expect(within(past).getByText('Delivered')).toBeInTheDocument();
    expect(within(past).queryByRole('progressbar')).not.toBeInTheDocument();
  });

  it('leaves out the in-progress section when every order is done', () => {
    useCustomerOrdersQueryMock.mockReturnValue(
      ordersQuery({ data: [order({ status: 'CANCELLED' })] }),
    );
    render(<MyOrdersPage />);

    expect(
      screen.queryByRole('region', { name: 'In progress' }),
    ).not.toBeInTheDocument();
    expect(screen.getByText('Cancelled')).toBeInTheDocument();
  });

  it('sends a customer with no orders to the shop', async () => {
    useCustomerOrdersQueryMock.mockReturnValue(ordersQuery({ data: [] }));
    const user = userEvent.setup();
    render(<MyOrdersPage />);

    expect(screen.getByText('No orders yet')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Start shopping' }));
    expect(pushMock).toHaveBeenCalledWith('/shop');
  });

  it('offers a retry instead of claiming there are no orders when loading fails', async () => {
    const refetch = jest.fn();
    useCustomerOrdersQueryMock.mockReturnValue(
      ordersQuery({ isError: true, refetch }),
    );
    const user = userEvent.setup();
    render(<MyOrdersPage />);

    expect(
      screen.getByText("We couldn't load your orders"),
    ).toBeInTheDocument();
    expect(screen.queryByText('No orders yet')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(refetch).toHaveBeenCalled();
  });
});
