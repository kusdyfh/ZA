import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DEFAULT_HOMEPAGE_TEXTS } from '@za/shared';
import { useOrderQuery } from '@/features/orders/api';
import OrderCardPage from './page';

jest.mock('next/navigation', () => ({ useParams: () => ({ id: 'order-1' }) }));
jest.mock('@/features/orders/api', () => ({ useOrderQuery: jest.fn() }));
jest.mock('@tanstack/react-query', () => ({
  useQuery: () => ({ data: DEFAULT_HOMEPAGE_TEXTS, isLoading: false }),
}));

const order = (greetingCardMessage: string | null) =>
  (useOrderQuery as jest.Mock).mockReturnValue({
    data: { id: 'order-1', orderNumber: 'ZA-1', greetingCardMessage },
    isLoading: false,
    isError: false,
  });

describe('OrderCardPage', () => {
  it('prints the card with what the customer wrote', async () => {
    order('مبروك التخرج');
    const print = jest.spyOn(window, 'print').mockImplementation();
    render(<OrderCardPage />);
    expect(screen.getByRole('img')).toHaveAccessibleName(
      /يُداوي\. مبروك التخرج$/,
    );
    await userEvent
      .setup()
      .click(screen.getByRole('button', { name: 'Print' }));
    expect(print).toHaveBeenCalled();
    expect(screen.getByRole('link', { name: 'Back to order' })).toHaveAttribute(
      'href',
      '/orders/order-1',
    );
  });

  it("has the store's words when she wrote nothing, and says so", () => {
    order(null);
    render(<OrderCardPage />);
    expect(screen.getByRole('img')).toHaveAccessibleName(
      /Your daily dose of comfort$/,
    );
    expect(screen.getByText(/wrote nothing of her own/)).toBeInTheDocument();
  });
});
