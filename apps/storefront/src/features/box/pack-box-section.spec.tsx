import { useEffect } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DEFAULT_HOMEPAGE_TEXTS, type HomepageTexts } from '@za/shared';
import type * as ApiClient from '@/lib/api/client';
import { apiFetch } from '@/lib/api/client';
import { useCustomerAuth } from '@/lib/auth/auth-context';
import { saveGreetingCardMessage } from '@/lib/cart/greeting-card-message';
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
/** The note can only be used while the box is open. */
const isOpen = () =>
  screen.getByRole('heading', { name: 'صندوقك' }).closest('[inert]') === null;

/** jsdom lays nothing out: here the rail is above y = 200 and the box below it, its front paper from 500 on. */
function layOut() {
  jest
    .spyOn(Element.prototype, 'getBoundingClientRect')
    .mockImplementation(function (this: Element) {
      const isOnRail =
        this.closest('[data-rail]') ?? this.querySelector('[data-rail]');
      const top = this.matches('[data-paper]') ? 500 : isOnRail ? 0 : 200;
      const bottom = isOnRail ? 200 : 600;
      const size = { width: 400, height: bottom - top };
      const edges = { left: 0, right: 400, top, bottom };
      return { x: 0, y: top, ...size, ...edges } as DOMRect;
    });
}

/** Presses on an outfit at one height, and lets go at another. */
const carry = (
  user: ReturnType<typeof userEvent.setup>,
  target: Element,
  from: number,
  to: number,
) =>
  user.pointer([
    { keys: '[MouseLeft>]', target, coords: { clientX: 200, clientY: from } },
    { coords: { clientX: 200, clientY: (from + to) / 2 } },
    { coords: { clientX: 200, clientY: to } },
    { keys: '[/MouseLeft]' },
  ]);

describe('PackBoxSection', () => {
  afterEach(() => jest.restoreAllMocks());
  beforeEach(() => {
    // A phone that asks for less movement: outfits are where they go at once.
    window.matchMedia = (query) =>
      ({
        matches: query.includes('reduced-motion'),
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
      }) as unknown as MediaQueryList;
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

  it('is closed until an outfit is tapped, and again once it is empty', async () => {
    const { user, container } = show();
    const outfit = await hanger('سباركل، وردي');
    expect(isOpen()).toBe(false);
    expect(inBox(container)).toBe(0);
    expect(
      screen.getByText('اضغطي على قطعة أو اسحبيها إلى الصندوق.'),
    ).toBeInTheDocument();

    await user.click(outfit);
    expect(isOpen()).toBe(true);
    expect(outfit).toHaveAttribute('aria-pressed', 'true');
    expect(inBox(container)).toBe(1);
    expect(
      screen.getByText('اختاري المقاس حتى تنضاف إلى السلة.'),
    ).toBeInTheDocument();

    await user.click(button('أخرجيها'));
    expect(isOpen()).toBe(false);
    expect(outfit).toHaveAttribute('aria-pressed', 'false');
    // Its button is gone, so the keyboard goes on from its hanger.
    expect(outfit).toHaveFocus();
    expect(asked).toEqual([]);
  });

  it('brings a free greeting card with the first piece, for her to write on', async () => {
    // jsdom has no dialogs yet.
    HTMLDialogElement.prototype.showModal = function () {
      this.open = true;
    };
    HTMLDialogElement.prototype.close = function () {
      this.open = false;
      this.dispatchEvent(new Event('close'));
    };
    act(() => saveGreetingCardMessage(''));
    const { user } = show();
    const outfit = await hanger('سباركل، وردي');
    expect(screen.queryByText('بطاقة هدية من ZA')).not.toBeInTheDocument();

    await user.click(outfit);
    expect(screen.getByText('بطاقة هدية من ZA')).toBeInTheDocument();
    expect(screen.getByText('مجانًا')).toBeInTheDocument();
    const card = button('شاهدي بطاقة الهدية أو اكتبي عليها');
    expect(card.closest('[inert]')).toBeNull();

    await user.click(card);
    const dialog = within(
      screen.getByRole('dialog', { name: 'البطاقة التي في صندوقكِ' }),
    );
    expect(
      dialog.getByRole('img', { name: /Your daily dose of comfort/ }),
    ).toBeInTheDocument();
    await user.click(dialog.getByRole('button', { name: 'اكتبي عليها' }));
    const lines = dialog.getByRole('textbox', { name: 'كلامكِ' });
    expect(lines).toHaveFocus();
    await user.type(lines, 'مبروك التخرج');
    expect(dialog.getByText('الأحرف الباقية: 108')).toBeInTheDocument();
    await user.click(dialog.getByRole('button', { name: 'ثبّتي الكلام' }));
    expect(
      dialog.getByRole('img', { name: /مبروك التخرج/ }),
    ).toBeInTheDocument();
    await user.click(dialog.getByRole('button', { name: 'تمام' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(localStorage.getItem('za-greeting-card')).toBe('مبروك التخرج');

    // From the note, and back to what the store wrote.
    await user.click(button('غيّري الكلام'));
    await user.click(button('أعيدي كلام ZA'));
    expect(localStorage.getItem('za-greeting-card')).toBeNull();
    await user.click(button('إغلاق'));

    // It comes with pieces only, and is never in the cart.
    await user.click(button('أخرجيها'));
    expect(screen.queryByText('بطاقة هدية من ZA')).not.toBeInTheDocument();
    expect(asked).toEqual([]);
  });

  it('takes outfits in and out by hand, too', async () => {
    layOut();
    const { user, container } = show();
    const navy = await hanger('زايرا، نيلي');
    // Let go where it came from, it stays there; that wasn't a tap on it.
    await carry(user, navy, 100, 160);
    expect(navy).toHaveAttribute('aria-pressed', 'false');
    expect(isOpen()).toBe(false);

    await carry(user, navy, 100, 400);
    expect(navy).toHaveAttribute('aria-pressed', 'true');
    expect(isOpen()).toBe(true);
    await user.click(size('M'));
    await isInCart();

    const pieces = container.querySelectorAll('[data-place-of]');
    expect(pieces).toHaveLength(1);
    // By the paper that is folded over it, it can't be taken.
    await carry(user, pieces[0]!, 550, 100);
    expect(navy).toHaveAttribute('aria-pressed', 'true');
    await carry(user, pieces[0]!, 400, 100);
    expect(navy).toHaveAttribute('aria-pressed', 'false');
    expect(isOpen()).toBe(false);
    await waitFor(() => expect(cart.size).toBe(0));
  });

  it('puts a piece in the cart once its size is known, and the next ones in the same size at once', async () => {
    const { user, container } = show();
    await user.click(await hanger('زايرا، نيلي'));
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
    await user.click(await hanger('سباركل، وردي'));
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

    // Ordered: the box is empty, and shuts.
    cart.clear();
    await act(() => client.invalidateQueries({ queryKey: ['cart'] }));
    await waitFor(() => expect(isOpen()).toBe(false));
    expect(await hanger('زايرا، وردي')).toHaveAttribute(
      'aria-pressed',
      'false',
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
    const hangers = screen.getAllByRole('button', { name: /د\.ع$/ });
    expect(hangers).toHaveLength(12);
    await user.click(hangers[0]!);
    await user.click(size('M'));
    for (const other of hangers.slice(1, 10)) await user.click(other);
    await waitFor(() => expect(cart.size).toBe(10));
    await waitFor(() => expect(inBox(container)).toBe(10));
    expect(screen.queryByText(/الصندوق يتسع/)).not.toBeInTheDocument();

    await user.click(hangers[10]!);
    expect(hangers[10]).toHaveAttribute('aria-pressed', 'false');
    expect(
      screen.getByText('الصندوق يتسع لـ 10 قطع. أخرجي واحدة حتى تضيفي غيرها.'),
    ).toBeInTheDocument();
    expect(cart.size).toBe(10);
    // Twelve hangers and as many clicks take seconds on a busy computer.
  }, 15_000);

  it('asks for the size before it closes', async () => {
    const { user } = show();
    await user.click(await hanger('سباركل، وردي'));
    await user.click(button('أقفلي الصندوق'));

    expect(screen.getByRole('alert')).toHaveTextContent('اختاري المقاس أولًا');
    expect(size('M')).toHaveFocus();
    await user.click(size('M'));
    expect(screen.getByRole('alert')).toBeEmptyDOMElement();
  });

  it('closes on the way to checkout, and starts another box without touching the cart', async () => {
    const { user, container } = show();
    await user.click(await hanger('سباركل، وردي'));
    await user.click(size('M'));
    await isInCart();
    await user.click(button('أقفلي الصندوق'));

    expect(isOpen()).toBe(false);
    const ready = await screen.findByRole('heading', { name: 'صندوقك جاهز' });
    expect(ready.parentElement).toHaveFocus();
    expect(ready.parentElement).toHaveTextContent('قطعة واحدة · 60,000 د.ع');
    // Ordering needs an account.
    expect(screen.getByRole('link', { name: 'أكملي الطلب' })).toHaveAttribute(
      'href',
      '/login?redirect=%2Fcart&reason=checkout',
    );

    await user.click(button('افتحيه من جديد'));
    expect(isOpen()).toBe(true);
    await user.click(button('أقفلي الصندوق'));
    await user.click(await screen.findByRole('button', { name: 'صندوق آخر' }));
    // The outfit is lifted out before it is gone.
    await waitFor(() => expect(inBox(container)).toBe(0));
    expect([...cart]).toEqual([['sparkle-pink-M', 1]]);
    expect(asked).toHaveLength(1);
  });

  it('leaves the keyboard at the top of a page that loads with the box shut', async () => {
    const first = show();
    await first.user.click(await hanger('سباركل، وردي'));
    await first.user.click(size('M'));
    await first.user.click(button('أقفلي الصندوق'));
    await screen.findByRole('heading', { name: 'صندوقك جاهز' });
    first.unmount();

    show();
    await screen.findByRole('heading', { name: 'صندوقك جاهز' });
    expect(document.body).toHaveFocus();
  });

  it('leads a signed-in customer straight to checkout', async () => {
    auth.mockReturnValue({
      customer: { cartToken: 'hers' },
      isAuthenticated: true,
      isInitializing: false,
    });
    const { user } = show();
    await user.click(await hanger('سباركل، وردي'));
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
    await user.click(await hanger('سباركل، وردي'));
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
    // Empty, it is only open to say so.
    expect(isOpen()).toBe(true);
    isAway = false;
    await user.click(button('أعيدي المحاولة'));
    await waitFor(() => expect(cart.size).toBe(0));
    expect(isOpen()).toBe(false);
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
    const { user } = show({
      'showcase.title': 'Pack your box',
      'showcase.close': 'Close it',
    });
    await user.click(
      await screen.findByRole('button', { name: /^Zayra, Navy, IQD\s60,000$/ }),
    );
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
