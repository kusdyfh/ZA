import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DEFAULT_DOLL_SETTINGS, type DollProduct } from '@za/shared';
import { ToastProvider } from '@za/ui';
import type * as ApiClient from '@/lib/api/client';
import { apiFetch, apiFetchPaginated } from '@/lib/api/client';
import { ProductDetailContent } from './product-detail-content';

const mockOpenCart = jest.fn();
jest.mock('@/lib/api/client', () => ({
  ...jest.requireActual<typeof ApiClient>('@/lib/api/client'),
  apiFetch: jest.fn(),
  apiFetchPaginated: jest.fn(),
}));
jest.mock('@/lib/cart/use-cart-token', () => ({
  useCartToken: () => 'cart-1',
}));
jest.mock('@/lib/cart/cart-drawer-context', () => ({
  useCartDrawer: () => ({ open: mockOpenCart }),
}));
const api = apiFetch as jest.Mock;
const lists = apiFetchPaginated as jest.Mock;

// jsdom has none, and the toasts are told apart by it.
let lastId = 0;
Object.defineProperty(crypto, 'randomUUID', {
  value: () => String(++lastId),
});

const COLORS = [
  { id: 'teal', name: 'تركوازي / Teal', hexCode: '#005a66' },
  { id: 'fuchsia', name: 'فوشي / Fuchsia', hexCode: '#e8567f' },
  { id: 'pink', name: 'وردي / Pink', hexCode: '#eeced7' },
];
const photo = (n: number) =>
  `http://api/uploads/products/0000000${n}-0000-4000-8000-000000000000.png`;

/** A product as its page gets it, in the colors given. */
function detail(slug: string, price: string, colorIds: string[]) {
  return {
    product: {
      id: slug,
      name: slug,
      slug,
      price,
      discountPrice: null,
      currency: 'IQD',
      shortDescription: null,
    },
    variants: colorIds.map((colorId) => ({
      id: `${slug}-${colorId}`,
      productId: slug,
      sku: `${slug}-${colorId}`,
      colorId,
      sizeId: null,
      priceOverride: null,
    })),
    media: colorIds.map((colorId, index) => ({
      id: `${slug}-${colorId}`,
      type: 'IMAGE',
      url: photo(index),
      altText: `${slug} ${colorId}`,
      sortOrder: index,
      isCover: index === 0,
      colorId,
    })),
    specifications: [],
    related: [],
    crossSell: [],
    upSell: [],
  };
}
const PRODUCTS: Record<string, ReturnType<typeof detail>> = {
  scrub: detail('scrub', '60000', ['teal', 'fuchsia']),
  doll: detail('doll', '25000', ['teal', 'pink']),
};
/** The dolls as the cabinet's list gives them. */
const dollsIn = (soldOut: string[] = []): DollProduct[] => [
  {
    id: 'doll',
    name: 'دمية / Doll',
    slug: 'doll',
    currency: 'IQD',
    colors: COLORS.filter(({ id }) => id !== 'fuchsia'),
    variants: ['teal', 'pink'].map((colorId) => ({
      id: `doll-${colorId}`,
      colorId,
      price: '25000',
      inStock: !soldOut.includes(colorId),
    })),
    photos: [
      { url: photo(0), colorId: 'teal' },
      { url: photo(1), colorId: 'pink' },
    ],
  },
];
const CHEAPER = {
  ...DEFAULT_DOLL_SETTINGS,
  discount: { enabled: true, kind: 'percent', value: 20 },
};

let dolls: DollProduct[] | Error;
let settings: unknown;
/** Scrubs in the cart that have no doll yet. */
let scrubsInCart: number;
let added: string[];

function answer(
  path: string,
  options?: { body?: { variantId: string; quantity: number } },
): unknown {
  if (path.startsWith('/catalog/storefront/product-options')) {
    if (dolls instanceof Error) throw dolls;
    return dolls;
  }
  if (path === '/storefront/dolls/settings') return { settings };
  if (path.startsWith('/checkout/cart?')) {
    return { items: [], subtotal: 0, scrubsWithoutDoll: scrubsInCart };
  }
  const [, slug] = /products\/(\w+)\/detail$/.exec(path) ?? [];
  if (slug) return PRODUCTS[slug];
  const { variantId, quantity } = options!.body!;
  added.push(`${variantId} × ${quantity}`);
  return {};
}

async function show(slug: string) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <ToastProvider>
        <ProductDetailContent slug={slug} />
      </ToastProvider>
    </QueryClientProvider>,
  );
  await screen.findByRole('heading', { name: slug });
  await waitFor(() => expect(client.isFetching()).toBe(0));
  return { user: userEvent.setup() };
}

const offer = (name: RegExp) => screen.getByRole('link', { name });
const button = (name: string) => screen.getByRole('button', { name });

describe('ProductDetailContent', () => {
  beforeEach(() => {
    dolls = dollsIn();
    settings = CHEAPER;
    scrubsInCart = 0;
    added = [];
    mockOpenCart.mockClear();
    api
      .mockReset()
      .mockImplementation((path: string, options?: object) =>
        Promise.resolve().then(() => answer(path, options)),
      );
    lists
      .mockReset()
      .mockImplementation((path: string) =>
        Promise.resolve({ data: path.includes('/colors') ? COLORS : [] }),
      );
  });

  it('offers the doll in the scrub’s color, and leads to her in the cabinet', async () => {
    await show('scrub');
    const twin = offer(/توأم سكرابكِ/);
    expect(twin).toHaveAttribute('href', '/dolls?doll=doll-teal');
    expect(twin).toHaveTextContent('25,000 د.ع ويّا أي سكراب 20,000 د.ع');
    expect(screen.getByAltText('scrub teal')).toBeInTheDocument();
    expect(button('Add to cart')).toBeEnabled();
  });

  it('shows her lower price as hers once a scrub is in the cart', async () => {
    scrubsInCart = 1;
    await show('scrub');
    const twin = offer(/توأم سكرابكِ/);
    expect(twin).not.toHaveTextContent('ويّا أي سكراب');
    expect(screen.getByText('25,000 د.ع').tagName).toBe('S');
    expect(twin).toHaveTextContent('20,000 د.ع');
  });

  it('offers the nearest doll with a scrub in a color none wears', async () => {
    const { user } = await show('scrub');
    await user.click(screen.getByRole('radio', { name: /Fuchsia/ }));
    expect(offer(/صديقة لسكرابكِ/)).toHaveAttribute(
      'href',
      '/dolls?doll=doll-pink',
    );
  });

  it('tells on a doll’s own page what she costs with a scrub, and offers no other', async () => {
    await show('doll');
    expect(screen.getByText(/ويّا أي سكراب/)).toHaveTextContent('20,000 د.ع');
    expect(
      screen.queryByRole('link', { name: /سكرابكِ/ }),
    ).not.toBeInTheDocument();
  });

  it('shows one price while the store takes nothing off', async () => {
    settings = DEFAULT_DOLL_SETTINGS;
    await show('scrub');
    expect(offer(/توأم سكرابكِ/)).toHaveTextContent(
      /بنفس الصندوق 25,000 د\.ع$/,
    );
  });

  it.each([
    ['staff turned the offer off', () => (settings = { twinEnabled: false })],
    ['every doll is sold out', () => (dolls = dollsIn(['teal', 'pink']))],
    ['there is no doll', () => (dolls = [])],
    ['the dolls can’t be had', () => (dolls = new Error('Failed to fetch'))],
  ])('sells the scrub alone when %s', async (_, change) => {
    change();
    const { user } = await show('scrub');
    expect(
      screen.queryByRole('link', { name: /سكرابكِ/ }),
    ).not.toBeInTheDocument();
    await user.click(button('Add to cart'));
    await waitFor(() => expect(added).toEqual(['scrub-teal × 1']));
  });
});
