import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  useCustomerCartCountsQuery,
  useCustomerCartsQuery,
  type CustomerCart,
} from '@/features/carts/api';
import { ApiError } from '@/lib/api/client';
import { LocaleProvider } from '@/lib/i18n';
import CartsPage from './page';

jest.mock('@/features/carts/api', () => ({
  useCustomerCartsQuery: jest.fn(),
  useCustomerCartCountsQuery: jest.fn(),
}));

const listMock = useCustomerCartsQuery as jest.Mock;

const sara: CustomerCart = {
  id: 'cart-1',
  customer: {
    id: 'customer-1',
    firstName: 'Sara',
    lastName: 'Ali',
    email: 'sara@example.com',
    phone: '+9647701234567',
    marketingOptIn: false,
  },
  items: [
    {
      variantId: 'variant-1',
      productId: 'product-1',
      productName: 'Sparkle',
      colorName: 'Navy',
      colorHex: '#001F3F',
      sizeLabel: 'M',
      photoUrl: null,
      quantity: 2,
      unitPrice: 60000,
    },
  ],
  discountTotal: 0,
  total: 120000,
  currencyCode: 'IQD',
  lastActivityAt: '2026-12-29T10:00:00.000Z',
};

function listing(data: CustomerCart[]) {
  return {
    data: {
      data,
      meta: { page: 1, limit: 20, total: data.length, totalPages: 1 },
    },
    isLoading: false,
    isPlaceholderData: false,
    error: null,
  };
}

describe('CartsPage', () => {
  beforeEach(() => {
    listMock.mockReset().mockReturnValue(listing([sara]));
    (useCustomerCartCountsQuery as jest.Mock).mockReturnValue({
      data: { customers: 1, guests: 4 },
    });
  });

  it('shows whose cart it is, what is in it, and what it costs', () => {
    render(<CartsPage />);

    const card = within(screen.getByRole('article', { name: 'Sara Ali' }));
    expect(card.getByRole('link', { name: 'Sara Ali' })).toHaveAttribute(
      'href',
      '/customers/customer-1',
    );
    expect(card.getByRole('link', { name: 'Sparkle' })).toHaveAttribute(
      'href',
      '/products/product-1',
    );
    expect(card.getByText('Navy')).toBeInTheDocument();
    expect(card.getByText('Size M')).toBeInTheDocument();
    expect(card.getByText('IQD 120000')).toBeInTheDocument();
  });

  it('writes the reminder, for staff to send themselves', () => {
    render(<CartsPage />);

    const href = screen
      .getByRole('link', { name: /Remind Sara Ali on WhatsApp/ })
      .getAttribute('href')!;
    expect(href).toMatch(/^https:\/\/wa\.me\/9647701234567\?text=/);
    const text = decodeURIComponent(href.split('text=')[1]!);
    expect(text).toContain('• Sparkle (Navy، Size M) × 2');
    expect(text).toContain('/cart');
  });

  it('offers no reminder without a number to send it to', () => {
    listMock.mockReturnValue(
      listing([{ ...sara, customer: { ...sara.customer!, phone: null } }]),
    );
    render(<CartsPage />);

    expect(screen.getByText('No phone number')).toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: /WhatsApp/ }),
    ).not.toBeInTheDocument();
  });

  it('keeps visitors apart, and says why they have no name', async () => {
    const user = userEvent.setup();
    render(<CartsPage />);
    listMock.mockReturnValue(listing([{ ...sara, customer: null }]));
    await user.click(screen.getByText('Visitors (4)'));

    expect(listMock).toHaveBeenLastCalledWith(
      expect.objectContaining({ owner: 'guests', page: 1 }),
    );
    expect(
      screen.getByRole('article', { name: 'Visitor without an account' }),
    ).toBeInTheDocument();
    expect(screen.getByText(/have not signed in/)).toBeInTheDocument();
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();
  });

  it('searches by customer', async () => {
    const user = userEvent.setup();
    listMock.mockReturnValue(listing([]));
    render(<CartsPage />);
    await user.type(screen.getByRole('searchbox'), 'sara');

    await waitFor(() =>
      expect(listMock).toHaveBeenLastCalledWith(
        expect.objectContaining({ owner: 'customers', search: 'sara' }),
      ),
    );
    expect(screen.getByText('No cart matches')).toBeInTheDocument();
  });

  it('speaks Arabic', () => {
    render(
      <LocaleProvider initialLocale="ar">
        <CartsPage />
      </LocaleProvider>,
    );
    expect(
      screen.getByRole('heading', { name: 'سلات العملاء' }),
    ).toBeInTheDocument();
    expect(screen.getByText(/قطعتان/)).toBeInTheDocument();
  });

  it('is closed to staff who may not see customers', () => {
    listMock.mockReturnValue({
      data: undefined,
      isLoading: false,
      error: new ApiError('FORBIDDEN', 'Forbidden', 403),
    });
    render(<CartsPage />);
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();
  });
});
