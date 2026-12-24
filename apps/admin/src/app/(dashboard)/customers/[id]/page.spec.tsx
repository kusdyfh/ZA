import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import CustomerPage from './page';
import {
  useCreatePasswordResetLinkMutation,
  useCustomerOrdersQuery,
  useCustomerQuery,
} from '@/features/customers/api';
import type { Customer } from '@/features/customers/types';
import type { Order } from '@/features/orders/types';
import { ApiError } from '@/lib/api/client';

const pushMock = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock, replace: jest.fn() }),
  useParams: () => ({ id: 'customer-1' }),
}));

jest.mock('@/features/customers/api', () => ({
  useCustomerQuery: jest.fn(),
  useCustomerOrdersQuery: jest.fn(),
  useCreatePasswordResetLinkMutation: jest.fn(),
}));

const useCustomerQueryMock = useCustomerQuery as jest.Mock;
const useCustomerOrdersQueryMock = useCustomerOrdersQuery as jest.Mock;

const customer: Customer = {
  id: 'customer-1',
  email: 'sara@example.com',
  firstName: 'Sara',
  lastName: 'Ali',
  phone: '+9647701234567',
  marketingOptIn: true,
  cartToken: 'cart-1',
  createdAt: '2026-12-20T10:00:00.000Z',
  updatedAt: '2026-12-20T10:00:00.000Z',
};

const order = {
  id: 'order-1',
  orderNumber: 'ZA-20261220-7K2M',
  status: 'DELIVERED',
  total: '50000',
  currencyCode: 'IQD',
  createdAt: '2026-12-20T12:00:00.000Z',
} as unknown as Order;

describe('CustomerPage', () => {
  beforeEach(() => {
    pushMock.mockClear();
    (useCreatePasswordResetLinkMutation as jest.Mock).mockReturnValue({
      mutate: jest.fn(),
      isPending: false,
      isError: false,
    });
    useCustomerOrdersQueryMock.mockReturnValue({
      data: [order],
      isLoading: false,
    });
  });

  it('shows the account, its reset link card and its orders', async () => {
    useCustomerQueryMock.mockReturnValue({
      data: customer,
      isLoading: false,
      error: null,
    });
    const user = userEvent.setup();
    render(<CustomerPage />);

    expect(useCustomerQueryMock).toHaveBeenCalledWith('customer-1');
    expect(
      screen.getByRole('heading', { name: 'Sara Ali' }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Signed up on/)).toBeInTheDocument();
    expect(screen.getByText('sara@example.com')).toBeInTheDocument();
    expect(screen.getByText('+964 770 123 4567')).toBeInTheDocument();
    expect(screen.getByText('Yes')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Create a reset link' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /All customers/ })).toHaveAttribute(
      'href',
      '/customers',
    );

    const orderLink = screen.getByRole('link', { name: 'ZA-20261220-7K2M' });
    expect(orderLink).toHaveAttribute('href', '/orders/order-1');
    const row = orderLink.closest('tr')!;
    await user.click(within(row).getByText(/delivered/i));
    expect(pushMock).toHaveBeenCalledWith('/orders/order-1');
  });

  it('says when the account does not exist', () => {
    useCustomerQueryMock.mockReturnValue({
      data: undefined,
      isLoading: false,
      error: new ApiError('CUSTOMER_NOT_FOUND', 'Not found.', 404),
    });
    render(<CustomerPage />);

    expect(screen.getByText('Customer not found')).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /All customers/ }),
    ).toBeInTheDocument();
  });

  it('explains when the staff member may not see customers', () => {
    useCustomerQueryMock.mockReturnValue({
      data: undefined,
      isLoading: false,
      error: new ApiError('FORBIDDEN', 'Forbidden', 403),
    });
    render(<CustomerPage />);

    expect(screen.getByText('Access denied')).toBeInTheDocument();
  });
});
