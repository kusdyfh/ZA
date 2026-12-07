import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import OrderConfirmationPage from './page';
import { useOrderConfirmationQuery } from '@/features/orders/api';

const pushMock = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock, replace: jest.fn() }),
}));
jest.mock('@/features/orders/api', () => ({
  useOrderConfirmationQuery: jest.fn(),
}));

const useOrderConfirmationQueryMock = useOrderConfirmationQuery as jest.Mock;

const ORDER = {
  id: 'order-1',
  orderNumber: 'ORD-1',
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
    render(<OrderConfirmationPage params={{ orderId: 'order-1' }} />);

    expect(
      screen.getByRole('heading', { name: 'Thank you for your order!' }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Track your order' }));
    expect(pushMock).toHaveBeenCalledWith('/account/orders/order-1');
  });

  it('points to My orders when the confirmation is no longer in this session', async () => {
    useOrderConfirmationQueryMock.mockReturnValue({ data: undefined });
    const user = userEvent.setup();
    render(<OrderConfirmationPage params={{ orderId: 'order-1' }} />);

    await user.click(screen.getByRole('button', { name: 'Go to my orders' }));
    expect(pushMock).toHaveBeenCalledWith('/account/orders');
  });
});
