import { useEffect } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DEFAULT_HOMEPAGE_TEXTS, type HomepageTexts } from '@za/shared';
import type * as ApiClient from '@/lib/api/client';
import { apiFetch } from '@/lib/api/client';
import { useCustomerAuth } from '@/lib/auth/auth-context';
import type { ProductOptions } from './outfits';
import { PackBoxSection } from './pack-box-section';

jest.mock('@/lib/api/client', () => ({
  ...jest.requireActual<typeof ApiClient>('@/lib/api/client'),
  apiFetch: jest.fn(),
}));
jest.mock('@/lib/auth/auth-context', () => ({ useCustomerAuth: jest.fn() }));
// jsdom draws nothing in 3D, so the section is tested with its flat box,
// the one a visitor gets when the box's script doesn't arrive.
jest.mock('next/script', () => ({
  __esModule: true,
  default: function NoScript({ onError }: { onError: () => void }) {
    useEffect(() => onError(), [onError]);
    return null;
  },
}));

const api = apiFetch as jest.Mock;
const auth = useCustomerAuth as jest.Mock;

const PINK = {
  id: 'pink',
  name: 'وردي / Pink',
  hexCode: '#f4b8cf',
  note: null,
};
const NAVY = {
  id: 'navy',
  name: 'نيلي / Navy',
  hexCode: '#141a55',
  note: null,
};
const LATE = { ...NAVY, note: 'طلب مسبق' };

function product(
  slug: string,
  name: string,
  colors: ProductOptions['colors'],
): ProductOptions {
  const sizes = ['M', 'L'];
  return {
    id: slug,
    name,
    slug,
    currency: 'IQD',
    colors,
    sizes: sizes.map((label) => ({ id: label, label })),
    variants: colors.flatMap(({ id }) =>
      sizes.map((label) => ({
        id: `${slug}-${id}-${label}`,
        colorId: id,
        sizeId: label,
        price: '60000',
      })),
    ),
    photos: colors.map(({ id }, index) => ({
      url: `http://api/uploads/products/${slug.length}${index}000000-0000-4000-8000-000000000000.png`,
      colorId: id,
    })),
  };
}
const PRODUCTS = [
  product('sparkle', 'سباركل / Sparkle', [PINK, LATE]),
  product('zayra', 'زايرا / Zayra', [PINK, NAVY]),
];

/** The store's cart, and what the section asked of it. */
let cart: Map<string, number>;
let asked: string[];
let isAway: boolean;
let offered: ProductOptions[];

interface Sent {
  method?: string;
  body?: { variantId: string; quantity: number };
}

function answer(path: string, { method = 'GET', body }: Sent = {}): unknown {
  if (path.startsWith('/catalog/storefront/product-options')) return offered;
  if (method === 'GET') {
    return {
      items: [...cart].map(([variantId, quantity]) => ({
        variantId,
        quantity,
      })),
    };
  }
  const { variantId, quantity } = body!;
  asked.push(`${method} ${variantId}${quantity ? ` ${quantity}` : ''}`);
  if (isAway) throw new Error('Failed to fetch');
  if (method === 'POST') {
    cart.set(variantId, (cart.get(variantId) ?? 0) + quantity);
  } else if (method === 'PATCH') cart.set(variantId, quantity);
  else cart.delete(variantId);
  return {};
}

function show(texts: Partial<HomepageTexts> = {}) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const view = render(
    <QueryClientProvider client={client}>
      <PackBoxSection texts={{ ...DEFAULT_HOMEPAGE_TEXTS, ...texts }} />
    </QueryClientProvider>,
  );
  return { ...view, client, user: userEvent.setup() };
}

const hanger = (name: string) =>
  screen.findByRole('button', { name: new RegExp(`^${name}، .*د\\.ع$`) });
const size = (label: string) => screen.getByRole('radio', { name: label });
const color = (label: string) => screen.getByRole('radio', { name: label });
const button = (name: string) => screen.getByRole('button', { name });
const isInCart = () => screen.findByText('في السلة');
/** The outfits lying in the box, by picture. */
const inBox = (container: HTMLElement) =>
  container.querySelectorAll('img[src*="/cutouts/v1/box/"]').length;

describe('PackBoxSection', () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    // A guest who has been here before (jsdom can't make up a token).
    window.localStorage.setItem('za-guest-token', 'guest');
    cart = new Map();
    asked = [];
    isAway = false;
    offered = PRODUCTS;
    auth.mockReturnValue({ customer: null, isInitializing: false });
    api
      .mockReset()
      .mockImplementation((path: string, options?: Sent) =>
        Promise.resolve().then(() => answer(path, options)),
      );
  });

  it('starts with the newest outfit in the box, as a suggestion that isn’t in the cart', async () => {
    const { container } = show();
    expect(await hanger('سباركل، وردي')).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(await hanger('زايرا، نيلي')).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    expect(inBox(container)).toBe(1);
    expect(
      screen.getByText('اختاري المقاس حتى تنضاف إلى السلة.'),
    ).toBeInTheDocument();
    expect(asked).toEqual([]);
  });

  it('puts a piece in the cart once its size is known, and the next ones in the same size at once', async () => {
    const { user, container } = show();
    await user.click(await hanger('زايرا، نيلي'));
    // The suggestion has made room for what she picked herself.
    expect(await hanger('سباركل، وردي')).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    expect(asked).toEqual([]);

    await user.click(size('L'));
    await isInCart();
    await user.click(await hanger('سباركل، وردي'));
    await isInCart();

    expect(asked).toEqual(['POST zayra-navy-L 1', 'POST sparkle-pink-L 1']);
    expect([...cart]).toEqual([
      ['zayra-navy-L', 1],
      ['sparkle-pink-L', 1],
    ]);
    await waitFor(() => expect(inBox(container)).toBe(2));
    expect(screen.getByText('(قطعتان)')).toBeInTheDocument();
    expect(screen.getByText('120,000 د.ع')).toBeInTheDocument();
  });

  it('changes it in the cart with its size and color, and shows the color’s note', async () => {
    const { user } = show();
    await hanger('سباركل، وردي');
    await user.click(size('M'));
    await isInCart();
    await user.click(size('L'));
    await waitFor(() => expect([...cart]).toEqual([['sparkle-pink-L', 1]]));

    await user.click(color('نيلي'));
    await waitFor(() => expect([...cart]).toEqual([['sparkle-navy-L', 1]]));
    expect(screen.getByText('طلب مسبق')).toBeInTheDocument();
    // The new one is always there before the old one goes.
    expect(asked).toEqual([
      'POST sparkle-pink-M 1',
      'POST sparkle-pink-L 1',
      'DELETE sparkle-pink-M',
      'POST sparkle-navy-L 1',
      'DELETE sparkle-pink-L',
    ]);
  });

  it('takes a piece out of the cart when it leaves the box, but not what she had there already', async () => {
    cart.set('zayra-navy-M', 1);
    const { user } = show();
    await user.click(await hanger('زايرا، نيلي'));
    await user.click(size('M'));
    await isInCart();
    expect(cart.get('zayra-navy-M')).toBe(2);

    await user.click(await hanger('زايرا، نيلي'));
    await waitFor(() => expect(cart.get('zayra-navy-M')).toBe(1));
    expect(
      screen.getByText('الصندوق فارغ. اختاري قطعة من العلّاقة.'),
    ).toBeInTheDocument();

    await user.click(await hanger('سباركل، وردي'));
    await user.click(size('M'));
    await isInCart();
    await user.click(button('أخرجيها'));
    await waitFor(() => expect([...cart]).toEqual([['zayra-navy-M', 1]]));
  });

  it('takes a piece out of the box when it leaves the cart', async () => {
    const { user, client } = show();
    await user.click(await hanger('زايرا، نيلي'));
    await user.click(size('M'));
    await isInCart();
    await user.click(await hanger('زايرا، وردي'));
    await isInCart();

    // In the cart drawer, say.
    cart.delete('zayra-navy-M');
    await act(() => client.invalidateQueries({ queryKey: ['cart'] }));
    await waitFor(async () =>
      expect(await hanger('زايرا، نيلي')).toHaveAttribute(
        'aria-pressed',
        'false',
      ),
    );
    expect(await hanger('زايرا، وردي')).toHaveAttribute('aria-pressed', 'true');

    // Ordered: the box starts over.
    cart.clear();
    await act(() => client.invalidateQueries({ queryKey: ['cart'] }));
    await waitFor(async () =>
      expect(await hanger('سباركل، وردي')).toHaveAttribute(
        'aria-pressed',
        'true',
      ),
    );
    expect(asked).toHaveLength(2);
  });

  it('holds ten pieces, and says so', async () => {
    // Six products in two colors each.
    offered = ['لونا', 'نوفا', 'جوري', 'ميرا', 'سيلين', 'أوركيد'].map(
      (name, index) =>
        product(`p${index}`, `${name} / P${index}`, [PINK, NAVY]),
    );
    const { user, container } = show();
    await hanger('لونا، وردي');
    // All but the suggestion, whose hanger is empty.
    const others = screen.getAllByRole('button', {
      name: /د\.ع$/,
      pressed: false,
    });
    expect(others).toHaveLength(11);
    await user.click(others[0]!);
    await user.click(size('M'));
    for (const other of others.slice(1, 10)) await user.click(other);
    await waitFor(() => expect(cart.size).toBe(10));
    await waitFor(() => expect(inBox(container)).toBe(10));
    expect(screen.queryByText(/الصندوق يتسع/)).not.toBeInTheDocument();

    await user.click(others[10]!);
    expect(others[10]).toHaveAttribute('aria-pressed', 'false');
    expect(
      screen.getByText('الصندوق يتسع لـ 10 قطع. أخرجي واحدة حتى تضيفي غيرها.'),
    ).toBeInTheDocument();
    expect(cart.size).toBe(10);
  });

  it('asks for the size before it closes', async () => {
    const { user } = show();
    await hanger('سباركل، وردي');
    await user.click(button('أقفلي الصندوق'));

    expect(screen.getByRole('alert')).toHaveTextContent('اختاري المقاس أولًا');
    expect(size('M')).toHaveFocus();
    await user.click(size('M'));
    expect(screen.getByRole('alert')).toBeEmptyDOMElement();
  });

  it('closes on the way to checkout, and starts another box without touching the cart', async () => {
    const { user, container } = show();
    await hanger('سباركل، وردي');
    await user.click(size('M'));
    await isInCart();
    await user.click(button('أقفلي الصندوق'));

    const ready = await screen.findByRole('heading', { name: 'صندوقك جاهز' });
    expect(ready.parentElement).toHaveFocus();
    expect(
      within(ready.parentElement!).getByText('قطعة واحدة · 60,000 د.ع'),
    ).toBeInTheDocument();
    // Ordering needs an account.
    expect(screen.getByRole('link', { name: 'أكملي الطلب' })).toHaveAttribute(
      'href',
      '/login?redirect=%2Fcart&reason=checkout',
    );

    await user.click(button('افتحيه من جديد'));
    expect(button('أقفلي الصندوق')).toBeInTheDocument();
    await user.click(button('أقفلي الصندوق'));
    await user.click(await screen.findByRole('button', { name: 'صندوق آخر' }));
    // The outfit is lifted out before it is gone.
    await waitFor(() => expect(inBox(container)).toBe(0));
    expect([...cart]).toEqual([['sparkle-pink-M', 1]]);
    expect(asked).toHaveLength(1);
  });

  it('leads a signed-in customer straight to checkout', async () => {
    auth.mockReturnValue({
      customer: { cartToken: 'hers' },
      isAuthenticated: true,
      isInitializing: false,
    });
    const { user } = show();
    await hanger('سباركل، وردي');
    await user.click(size('M'));
    await user.click(button('أقفلي الصندوق'));
    expect(
      await screen.findByRole('link', { name: 'أكملي الطلب' }),
    ).toHaveAttribute('href', '/checkout');
    expect(api).toHaveBeenCalledWith(
      '/checkout/cart/items',
      expect.objectContaining({
        body: { guestToken: 'hers', variantId: 'sparkle-pink-M', quantity: 1 },
      }),
    );
  });

  it('says when the cart can’t be reached, and tries again', async () => {
    isAway = true;
    const { user } = show();
    await hanger('سباركل، وردي');
    await user.click(size('M'));
    await user.click(button('أقفلي الصندوق'));

    // It doesn't pretend: the box opens again on what is wrong.
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'لم تصل إلى السلة. تأكدي من الاتصال.',
    );
    expect(screen.queryByText('في السلة')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: 'صندوقك جاهز' }),
    ).not.toBeInTheDocument();

    isAway = false;
    await user.click(button('أعيدي المحاولة'));
    await isInCart();
    expect([...cart]).toEqual([['sparkle-pink-M', 1]]);

    isAway = true;
    await user.click(await hanger('سباركل، وردي'));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'ما زالت في السلة. تأكدي من الاتصال.',
    );
    isAway = false;
    await user.click(button('أعيدي المحاولة'));
    await waitFor(() => expect(cart.size).toBe(0));
  });

  it('comes back as she left it, and puts nothing in the cart twice', async () => {
    const first = show();
    await first.user.click(await hanger('زايرا، نيلي'));
    await first.user.click(size('M'));
    await isInCart();
    first.unmount();

    show();
    await waitFor(async () =>
      expect(await hanger('زايرا، نيلي')).toHaveAttribute(
        'aria-pressed',
        'true',
      ),
    );
    await isInCart();
    expect(asked).toEqual(['POST zayra-navy-M 1']);
    expect([...cart]).toEqual([['zayra-navy-M', 1]]);
  });

  it('speaks the language of its title', async () => {
    show({ 'showcase.title': 'Pack your box', 'showcase.close': 'Close it' });
    expect(
      await screen.findByRole('button', { name: /^Zayra, Navy, IQD\s60,000$/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Choose a size and it goes in your cart.'),
    ).toBeInTheDocument();
    expect(button('Close it')).toBeInTheDocument();
  });

  it('isn’t there without products', async () => {
    offered = [];
    const { container } = show();
    await waitFor(() => expect(api).toHaveBeenCalled());
    expect(container).toBeEmptyDOMElement();
  });
});
