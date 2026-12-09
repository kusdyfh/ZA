import { render, screen, within } from '@testing-library/react';
import OrderDetailPage from './page';
import { useCustomerAuth } from '@/lib/auth/auth-context';
import { useCustomerOrderQuery } from '@/features/orders/api';
import {
  useShippingMethodsQuery,
  useTrackShipmentQuery,
} from '@/features/shipping/api';
import type { Order } from '@/features/orders/types';
import type { Shipment } from '@/features/shipping/types';

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
  usePathname: () => '/account/orders/order-1',
  useParams: () => ({ id: 'order-1' }),
}));
jest.mock('@/lib/auth/auth-context', () => ({ useCustomerAuth: jest.fn() }));
jest.mock('@/features/orders/api', () => ({
  useCustomerOrderQuery: jest.fn(),
}));
jest.mock('@/features/shipping/api', () => ({
  useShippingMethodsQuery: jest.fn(),
  useTrackShipmentQuery: jest.fn(),
}));

const useCustomerAuthMock = useCustomerAuth as jest.Mock;
const useCustomerOrderQueryMock = useCustomerOrderQuery as jest.Mock;
const useShippingMethodsQueryMock = useShippingMethodsQuery as jest.Mock;
const useTrackShipmentQueryMock = useTrackShipmentQuery as jest.Mock;

const SHIPPED_ORDER: Order = {
  id: 'order-1',
  orderNumber: 'ORD-1',
  status: 'SHIPPED',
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
  subtotal: 90000,
  discountTotal: 0,
  shippingFee: 5000,
  taxTotal: 0,
  total: 95000,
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
      quantity: 2,
      lineTotal: 90000,
    },
  ],
  statusHistory: [
    {
      id: 'h1',
      status: 'CONFIRMED',
      note: 'Order confirmed (Cash on Delivery).',
      createdAt: '2026-12-08T00:48:56Z',
    },
    {
      id: 'h2',
      status: 'PREPARING',
      note: null,
      createdAt: '2026-12-08T09:00:00Z',
    },
    {
      id: 'h3',
      status: 'PACKED',
      note: null,
      createdAt: '2026-12-08T12:00:00Z',
    },
    {
      id: 'h4',
      status: 'SHIPPED',
      note: 'Handed to the courier this morning.',
      createdAt: '2026-12-09T08:00:00Z',
    },
  ],
  notes: [
    {
      id: 'n1',
      body: 'Thanks for shopping with us!',
      isInternal: false,
      createdAt: '2026-12-08T10:00:00Z',
    },
    {
      id: 'n2',
      body: 'Customer asked for a call before delivery.',
      isInternal: true,
      createdAt: '2026-12-08T10:05:00Z',
    },
  ],
  createdAt: '2026-12-08T00:48:55Z',
  updatedAt: '2026-12-09T08:00:00Z',
};

const EMPTY_SHIPMENT: Shipment = {
  id: 'shipment-1',
  orderId: 'order-1',
  status: 'PENDING',
  carrierName: null,
  trackingNumber: null,
  trackingUrl: null,
  dispatchedAt: null,
  deliveredAt: null,
  trackingEvents: [],
};

function orderQuery(overrides: Record<string, unknown>) {
  return {
    data: undefined,
    isLoading: false,
    isError: false,
    isRefetching: false,
    refetch: jest.fn(),
    ...overrides,
  };
}

function renderPage() {
  return render(<OrderDetailPage />);
}

describe('OrderDetailPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useCustomerAuthMock.mockReturnValue({
      isAuthenticated: true,
      isInitializing: false,
    });
    useShippingMethodsQueryMock.mockReturnValue({
      data: [{ id: 'method-1', name: 'Standard', minDays: 2, maxDays: 4 }],
    });
    useTrackShipmentQueryMock.mockReturnValue({ data: EMPTY_SHIPMENT });
  });

  it('keeps the order current while the page is open', () => {
    useCustomerOrderQueryMock.mockReturnValue(
      orderQuery({ data: SHIPPED_ORDER }),
    );
    renderPage();

    expect(useCustomerOrderQueryMock).toHaveBeenCalledWith('order-1', {
      live: true,
    });
  });

  it('says where the order is, how long delivery takes, and marks the current stage', () => {
    useCustomerOrderQueryMock.mockReturnValue(
      orderQuery({ data: SHIPPED_ORDER }),
    );
    renderPage();

    const status = screen.getByRole('region', { name: 'On the way' });
    expect(
      within(status).getByText(
        'Your order is with the courier and on its way to you.',
      ),
    ).toBeInTheDocument();
    expect(
      within(status).getByText('Delivery usually takes 2–4 days.'),
    ).toBeInTheDocument();

    const steps = within(status).getAllByRole('listitem');
    expect(steps.map((step) => step.textContent)).toEqual([
      expect.stringContaining('Confirmed, done'),
      expect.stringContaining('Preparing, done'),
      expect.stringContaining('Packed, done'),
      expect.stringContaining('On the way, current step'),
      expect.stringContaining('Delivered, not yet'),
    ]);
    expect(steps[3]).toHaveAttribute('aria-current', 'step');
    expect(steps[3]).toHaveTextContent('Handed to the courier this morning.');
  });

  it('shows the items, the totals, the payment and the delivery address', () => {
    useCustomerOrderQueryMock.mockReturnValue(
      orderQuery({ data: SHIPPED_ORDER }),
    );
    renderPage();

    const items = screen.getByRole('region', { name: 'Items (2)' });
    expect(within(items).getByText('Abaya')).toBeInTheDocument();
    expect(within(items).getByText('Total')).toBeInTheDocument();
    expect(
      screen.getByText('Cash on delivery · Pay when it arrives'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('region', { name: 'Delivery address' }),
    ).toHaveTextContent('Al-Ashar Street 12');
  });

  it('shows the messages meant for the customer, never the internal ones', () => {
    useCustomerOrderQueryMock.mockReturnValue(
      orderQuery({ data: SHIPPED_ORDER }),
    );
    renderPage();

    expect(
      screen.getByText('Thanks for shopping with us!'),
    ).toBeInTheDocument();
    expect(
      screen.queryByText('Customer asked for a call before delivery.'),
    ).not.toBeInTheDocument();
  });

  it('leaves out the courier section until there is courier news', () => {
    useCustomerOrderQueryMock.mockReturnValue(
      orderQuery({ data: SHIPPED_ORDER }),
    );
    renderPage();

    expect(
      screen.queryByRole('region', { name: 'Courier' }),
    ).not.toBeInTheDocument();
  });

  it('shows the courier and a tracking link once the store adds them', () => {
    useCustomerOrderQueryMock.mockReturnValue(
      orderQuery({ data: SHIPPED_ORDER }),
    );
    useTrackShipmentQueryMock.mockReturnValue({
      data: {
        ...EMPTY_SHIPMENT,
        status: 'IN_TRANSIT',
        carrierName: 'Basra Express',
        trackingNumber: 'BX-123',
        trackingUrl: 'https://courier.example/track/BX-123',
      },
    });
    renderPage();

    const courier = screen.getByRole('region', { name: 'Courier' });
    expect(within(courier).getByText('In transit')).toBeInTheDocument();
    expect(within(courier).getByText('Basra Express')).toBeInTheDocument();
    expect(
      within(courier).getByRole('link', { name: 'BX-123' }),
    ).toHaveAttribute('href', 'https://courier.example/track/BX-123');
  });

  it('shows where a cancelled order stopped and why, without a delivery estimate', () => {
    useCustomerOrderQueryMock.mockReturnValue(
      orderQuery({
        data: {
          ...SHIPPED_ORDER,
          status: 'CANCELLED',
          cancelReason: 'Out of stock in your size.',
          statusHistory: [
            SHIPPED_ORDER.statusHistory[0],
            {
              id: 'h5',
              status: 'CANCELLED',
              note: 'Out of stock in your size.',
              createdAt: '2026-12-08T10:00:00Z',
            },
          ],
        },
      }),
    );
    renderPage();

    const status = screen.getByRole('region', { name: 'Cancelled' });
    const steps = within(status).getAllByRole('listitem');
    expect(steps).toHaveLength(2);
    expect(steps[1]).toHaveTextContent('Out of stock in your size.');
    expect(
      within(status).queryByText(/Delivery usually takes/),
    ).not.toBeInTheDocument();
  });

  it('says so when the order is not in this account', () => {
    useCustomerOrderQueryMock.mockReturnValue(orderQuery({ data: undefined }));
    renderPage();

    expect(screen.getByText('Order not found')).toBeInTheDocument();
  });

  it('offers a retry when the order could not be loaded', () => {
    useCustomerOrderQueryMock.mockReturnValue(orderQuery({ isError: true }));
    renderPage();

    expect(screen.getByText("We couldn't load this order")).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Try again' }),
    ).toBeInTheDocument();
  });
});
