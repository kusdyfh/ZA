import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import CustomersPage from './page';
import { useCustomersQuery } from '@/features/customers/api';
import type { CustomerListItem } from '@/features/customers/types';
import { ApiError } from '@/lib/api/client';

const pushMock = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock, replace: jest.fn() }),
}));

jest.mock('@/features/customers/api', () => ({
  useCustomersQuery: jest.fn(),
}));

const useCustomersQueryMock = useCustomersQuery as jest.Mock;

const sara: CustomerListItem = {
  id: 'customer-1',
  firstName: 'Sara',
  lastName: 'Ali',
  email: 'sara@example.com',
  phone: '+9647701234567',
  marketingOptIn: false,
  orderCount: 3,
  createdAt: '2026-12-20T10:00:00.000Z',
};

const omar: CustomerListItem = {
  ...sara,
  id: 'customer-2',
  firstName: 'Omar',
  lastName: 'Hassan',
  email: 'omar@example.com',
  phone: null,
  orderCount: 0,
};

function listing(rows: CustomerListItem[], total = rows.length) {
  return {
    data: {
      data: rows,
      meta: {
        page: 1,
        limit: 20,
        total,
        totalPages: Math.max(1, Math.ceil(total / 20)),
      },
    },
    isLoading: false,
    error: null,
  };
}

describe('CustomersPage', () => {
  beforeEach(() => {
    pushMock.mockClear();
    useCustomersQueryMock.mockReset();
  });

  it('lists everyone who signed up, newest first, with how many there are', () => {
    useCustomersQueryMock.mockReturnValue(listing([sara, omar], 41));
    render(<CustomersPage />);

    expect(useCustomersQueryMock).toHaveBeenCalledWith({
      page: 1,
      limit: 20,
      search: '',
      sort: undefined,
    });
    expect(screen.getByText(/Accounts: 41/)).toBeInTheDocument();

    const rows = screen.getAllByRole('row');
    expect(rows).toHaveLength(3);
    const first = within(rows[1]!);
    expect(first.getByRole('link', { name: 'Sara Ali' })).toHaveAttribute(
      'href',
      '/customers/customer-1',
    );
    expect(first.getByText('sara@example.com')).toBeInTheDocument();
    expect(first.getByText('+964 770 123 4567')).toBeInTheDocument();
    expect(first.getByText('3')).toBeInTheDocument();
    // No phone number on the account: a dash, not an empty cell.
    expect(within(rows[2]!).getByText('—')).toBeInTheDocument();
  });

  it('opens a customer from their row', async () => {
    useCustomersQueryMock.mockReturnValue(listing([sara]));
    const user = userEvent.setup();
    render(<CustomersPage />);

    await user.click(screen.getByText('sara@example.com'));

    expect(pushMock).toHaveBeenCalledWith('/customers/customer-1');
  });

  it('searches once typing pauses, from the first page', async () => {
    useCustomersQueryMock.mockReturnValue(listing([sara]));
    const user = userEvent.setup();
    render(<CustomersPage />);

    await user.type(
      screen.getByRole('searchbox', { name: 'Search customers' }),
      ' 0770 ',
    );

    await waitFor(() =>
      expect(useCustomersQueryMock).toHaveBeenLastCalledWith(
        expect.objectContaining({ search: '0770', page: 1 }),
      ),
    );
    // Not once per key.
    const searches = useCustomersQueryMock.mock.calls.map(
      ([params]: [{ search: string }]) => params.search,
    );
    expect(searches).not.toContain('07');
  });

  it('sorts by a column', async () => {
    useCustomersQueryMock.mockReturnValue(listing([sara]));
    const user = userEvent.setup();
    render(<CustomersPage />);

    await user.click(screen.getByRole('button', { name: 'Orders' }));

    expect(useCustomersQueryMock).toHaveBeenLastCalledWith(
      expect.objectContaining({ sort: 'orderCount:asc' }),
    );
  });

  it('says so when nobody has signed up yet', () => {
    useCustomersQueryMock.mockReturnValue(listing([]));
    render(<CustomersPage />);

    expect(screen.getByText('No customers yet')).toBeInTheDocument();
  });

  it('says so when a search finds nobody', async () => {
    useCustomersQueryMock.mockReturnValue(listing([]));
    const user = userEvent.setup();
    render(<CustomersPage />);

    await user.type(screen.getByRole('searchbox'), 'zzz');

    expect(
      await screen.findByText('No customer matches “zzz”'),
    ).toBeInTheDocument();
  });

  it('explains when the staff member may not see customers', () => {
    useCustomersQueryMock.mockReturnValue({
      data: undefined,
      isLoading: false,
      error: new ApiError('FORBIDDEN', 'Forbidden', 403),
    });
    render(<CustomersPage />);

    expect(screen.getByText('Access denied')).toBeInTheDocument();
  });
});
