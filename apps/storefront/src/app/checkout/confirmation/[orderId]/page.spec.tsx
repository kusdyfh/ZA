import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import OrderConfirmationPage from './page';
import { useOrderConfirmationQuery } from '@/features/orders/api';

const pushMock = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock, replace: jest.fn() }),
  useParams: () => ({ orderId: 'order-1' }),
}));
jest.mock('@/features/orders/api', () => ({
  useOrderConfirmationQuery: jest.fn(),
}));

const useOrderConfirmationQueryMock = useOrderConfirmationQuery as jest.Mock;

const ORDER = {
  id: 'order-1',
  orderNumber: 'ORD-1',
  shippingFee: 5000,
  discountTotal: 0,
  total: 50000,
  currencyCode: 'IQD',
  items: [
    {
      id: 'item-1',
      productNameSnapshot: 'Abaya',
      quantity: 1,
      lineTotal: 45000,
    },
  ],
};

describe('OrderConfirmationPage', () => {
  beforeEach(() => jest.clearAllMocks());

  it('takes the customer straight to tracking the order just placed', async () => {
    useOrderConfirmationQueryMock.mockReturnValue({ data: ORDER });
    const user = userEvent.setup();
    render(<OrderConfirmationPage />);

    expect(
      screen.getByRole('heading', { name: 'Thank you for your order!' }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Track your order' }));
    expect(pushMock).toHaveBeenCalledWith('/account/orders/order-1');
  });

  it('shows what makes the total differ from its lines', () => {
    const amountOf = (label: string) =>
      screen.getByText(label).nextSibling?.textContent?.replace(/\u00a0/g, ' ');
    useOrderConfirmationQueryMock.mockReturnValue({
      data: { ...ORDER, discountTotal: 2500, total: 47500 },
    });
    const { rerender } = render(<OrderConfirmationPage />);
    expect(amountOf('Delivery')).toBe('IQD 5,000');
    expect(amountOf('Discount')).toBe('−IQD 2,500');
    expect(amountOf('Total')).toBe('IQD 47,500');

    useOrderConfirmationQueryMock.mockReturnValue({
      data: { ...ORDER, shippingFee: 0, total: 45000 },
    });
    rerender(<OrderConfirmationPage />);
    expect(screen.queryByText('Delivery')).not.toBeInTheDocument();
    expect(screen.queryByText('Discount')).not.toBeInTheDocument();
  });

  it('points to My orders when the confirmation is no longer in this session', async () => {
    useOrderConfirmationQueryMock.mockReturnValue({ data: undefined });
    const user = userEvent.setup();
    render(<OrderConfirmationPage />);

    await user.click(screen.getByRole('button', { name: 'Go to my orders' }));
    expect(pushMock).toHaveBeenCalledWith('/account/orders');
  });
});
