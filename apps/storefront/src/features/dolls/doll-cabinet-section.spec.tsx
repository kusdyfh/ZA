import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DEFAULT_DOLL_SETTINGS, type DollProduct } from '@za/shared';
import { ToastProvider } from '@za/ui';
import type * as ApiClient from '@/lib/api/client';
import { apiFetch } from '@/lib/api/client';
import { DollCabinetPage, DollCabinetSection } from './doll-cabinet-section';

const mockOpenCart = jest.fn();
jest.mock('@/lib/api/client', () => ({
  ...jest.requireActual<typeof ApiClient>('@/lib/api/client'),
  apiFetch: jest.fn(),
}));
jest.mock('@/lib/cart/use-cart-token', () => ({
  useCartToken: () => 'cart-1',
}));
jest.mock('@/lib/cart/cart-drawer-context', () => ({
  useCartDrawer: () => ({ open: mockOpenCart }),
}));
const api = apiFetch as jest.Mock;

// jsdom has none, and the toasts are told apart by it.
let lastId = 0;
Object.defineProperty(crypto, 'randomUUID', {
  value: () => String(++lastId),
});

const COLORS = [
  { id: 'pink', name: 'وردي / Pink', hexCode: '#eeced7' },
  { id: 'teal', name: 'تركوازي / Teal', hexCode: '#005a66' },
  { id: 'navy', name: 'نيلي / Navy', hexCode: '#121759' },
];
const PRODUCT: DollProduct = {
  id: 'doll',
  name: 'دمية ZA / ZA Doll',
  slug: 'za-doll',
  currency: 'IQD',
  colors: COLORS,
  variants: COLORS.map(({ id }) => ({
    id: `doll-${id}`,
    colorId: id,
    price: '25000.00',
    inStock: id !== 'pink',
  })),
  photos: COLORS.map(({ id }, index) => ({
    url: `http://api/uploads/products/0000000${index}-0000-4000-8000-000000000000.png`,
    colorId: id,
  })),
};
const SETTINGS = {
  ...DEFAULT_DOLL_SETTINGS,
  discount: { enabled: true, kind: 'amount', value: 5000 },
  dolls: {
    'doll-navy': { name: 'نونة', dose: 'حضنين', duration: '', note: '' },
  },
};

let dolls: DollProduct[] | Error;
let settings: unknown;
let addFails: boolean;
/** Scrubs in the cart that have no doll yet. */
let scrubsInCart: number;
let added: unknown[];

function answer(path: string, options?: { body?: unknown }): unknown {
  if (path.startsWith('/catalog/storefront/product-options')) {
    if (dolls instanceof Error) throw dolls;
    return dolls;
  }
  if (path === '/storefront/dolls/settings') return { settings };
  if (path.startsWith('/checkout/cart?')) {
    return { items: [], subtotal: 0, scrubsWithoutDoll: scrubsInCart };
  }
  if (addFails) throw new Error('Failed to fetch');
  added.push(options?.body);
  return {};
}

function show(section = <DollCabinetSection />) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <ToastProvider>{section}</ToastProvider>
    </QueryClientProvider>,
  );
  return { client, user: userEvent.setup() };
}

const cabinet = () => screen.findByRole('group', { name: 'صيدلية ZA الصغيرة' });
const place = async (name: string) =>
  within(await cabinet()).getByRole('button', { name: new RegExp(`^${name}`) });
/** The printed lines of the prescription, label and text. */
const lines = () =>
  screen
    .getAllByRole('term')
    .map((label) => `${label.textContent}: ${label.nextSibling?.textContent}`);

describe('DollCabinetSection', () => {
  beforeEach(() => {
    dolls = [PRODUCT];
    settings = SETTINGS;
    addFails = false;
    scrubsInCart = 0;
    added = [];
    mockOpenCart.mockClear();
    api
      .mockReset()
      .mockImplementation((path: string, options?: object) =>
        Promise.resolve().then(() => answer(path, options)),
      );
  });

  it('starts with the first doll in stock out in front, with her prescription', async () => {
    show();
    expect(await place('تركوازي')).toHaveAttribute('aria-pressed', 'true');
    expect(await place('نونة')).toHaveAttribute('aria-pressed', 'false');
    expect(
      screen.getByRole('img', { name: 'دمية ZA تركوازي' }),
    ).toBeInTheDocument();
    expect(lines()).toEqual([
      'الاسم: دمية ZA تركوازي',
      'الجرعة: حضن بعد كل دوام',
      'المدة: طول سنين الكلية',
    ]);
    expect(screen.getByText('25,000 د.ع')).toBeInTheDocument();
    expect(screen.getByText(/ويّا أي سكراب/)).toHaveTextContent('20,000 د.ع');
  });

  it('writes the prescription of the doll who is picked, and puts her in the cart', async () => {
    const { user } = show();
    await user.click(await place('نونة'));
    expect(await place('نونة')).toHaveAttribute('aria-pressed', 'true');
    expect(lines()).toEqual([
      'الاسم: نونة',
      'الجرعة: حضنين',
      'المدة: طول سنين الكلية',
    ]);

    await user.click(screen.getByRole('button', { name: 'ضيفيها للسلة' }));
    expect(await screen.findByText('في السلة')).toBeInTheDocument();
    expect(added).toEqual([
      { guestToken: 'cart-1', variantId: 'doll-navy', quantity: 1 },
    ]);
    expect(mockOpenCart).toHaveBeenCalledTimes(1);
  });

  it('says so when she didn’t reach the cart', async () => {
    addFails = true;
    const { user } = show();
    await place('تركوازي');
    await user.click(screen.getByRole('button', { name: 'ضيفيها للسلة' }));
    expect(
      await screen.findByText('لم تصل إلى السلة. تأكدي من الاتصال.'),
    ).toBeInTheDocument();
    expect(mockOpenCart).not.toHaveBeenCalled();
  });

  it('shows a doll who is sold out, but doesn’t sell her', async () => {
    const { user } = show();
    await user.click(await place('وردي'));
    expect(lines()[0]).toBe('الاسم: دمية ZA وردي');
    expect(
      screen.getByRole('button', { name: 'نفدت، ترجع قريبًا' }),
    ).toBeDisabled();
  });

  it('shows the lower price as hers once a scrub is in the cart', async () => {
    scrubsInCart = 1;
    show();
    await waitFor(() =>
      expect(screen.getByText('25,000 د.ع').tagName).toBe('S'),
    );
    expect(screen.getByText('20,000 د.ع')).toBeInTheDocument();
    expect(screen.queryByText(/ويّا أي سكراب/)).not.toBeInTheDocument();
  });

  it('has the doll who was asked for out in front on its own page, even with the homepage’s off', async () => {
    settings = { ...SETTINGS, cabinetEnabled: false };
    show(<DollCabinetPage dollId="doll-navy" />);
    expect(await place('نونة')).toHaveAttribute('aria-pressed', 'true');
    expect(
      screen.getByRole('heading', { level: 1, name: 'صيدلية ZA الصغيرة' }),
    ).toBeInTheDocument();
  });

  it('shows no price with a scrub while the store takes nothing off', async () => {
    settings = DEFAULT_DOLL_SETTINGS;
    show();
    await cabinet();
    expect(screen.queryByText(/ويّا أي سكراب/)).not.toBeInTheDocument();
  });

  it.each([
    ['staff turned it off', () => (settings = { cabinetEnabled: false })],
    ['there is no doll', () => (dolls = [])],
    ['the dolls can’t be had', () => (dolls = new Error('Failed to fetch'))],
  ])('isn’t there when %s', async (_, change) => {
    change();
    const { client } = show();
    await waitFor(() => expect(client.isFetching()).toBe(0));
    expect(api).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole('heading')).not.toBeInTheDocument();
  });
});
