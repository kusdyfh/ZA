import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CartDrawer } from './cart-drawer';
import { useCartQuery } from '../api';
import type { CartLineItem } from '../types';

const removeMock = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn() }),
}));
jest.mock('@/lib/cart/cart-drawer-context', () => ({
  useCartDrawer: () => ({ isOpen: true, close: jest.fn() }),
}));
jest.mock('@/lib/cart/use-cart-token', () => ({
  useCartToken: () => 'guest-token',
}));
jest.mock('../api', () => ({
  useCartQuery: jest.fn(),
  useUpdateCartItemMutation: () => ({ mutate: jest.fn() }),
  useRemoveCartItemMutation: () => ({ mutate: removeMock }),
}));

const PINK_M: CartLineItem = {
  variantId: 'zayra-pink-m',
  productName: 'زايرا / Zayra',
  sku: 'ZAYRA-PNK-M',
  colorName: 'بيبي بنك',
  colorHex: '#EECED7',
  sizeLabel: 'M',
  unitPrice: 60000,
  quantity: 1,
  lineTotal: 60000,
};
const NAVY_M: CartLineItem = {
  ...PINK_M,
  variantId: 'zayra-navy-m',
  sku: 'ZAYRA-NVY-M',
  colorName: 'نيلي',
  colorHex: '#121759',
};

function cartHolds(...items: CartLineItem[]) {
  (useCartQuery as jest.Mock).mockReturnValue({
    data: { items, subtotal: 120000, currencyCode: 'IQD' },
    isLoading: false,
  });
}

describe('CartDrawer', () => {
  beforeEach(() => removeMock.mockClear());

  it('tells two colors of one product apart', async () => {
    cartHolds(PINK_M, NAVY_M);
    render(<CartDrawer />);

    const [pink, navy] = screen.getAllByRole('listitem');
    expect(within(pink!).getByText('بيبي بنك')).toHaveAttribute('dir', 'auto');
    expect(within(navy!).getByText('نيلي')).toHaveAttribute('dir', 'auto');
    expect(screen.getAllByText('M')).toHaveLength(2);

    await userEvent.click(
      screen.getByRole('button', { name: 'Remove زايرا / Zayra, بيبي بنك, M' }),
    );
    expect(removeMock).toHaveBeenCalledWith({ variantId: 'zayra-pink-m' });
  });

  it('shows only what a piece has: a color without a size, a size without a color, or neither', () => {
    cartHolds(
      { ...NAVY_M, variantId: 'one-size', sizeLabel: null },
      { ...PINK_M, variantId: 'no-color', colorName: null, colorHex: null },
      {
        ...PINK_M,
        variantId: 'plain',
        colorName: null,
        colorHex: null,
        sizeLabel: null,
      },
    );
    render(<CartDrawer />);

    expect(
      screen
        .getAllByRole('button', { name: /^Remove/ })
        .map((button) => button.getAttribute('aria-label')),
    ).toEqual([
      'Remove زايرا / Zayra, نيلي',
      'Remove زايرا / Zayra, M',
      'Remove زايرا / Zayra',
    ]);
    // Nothing is left between the name and the SKU of the plain one.
    const plain = within(screen.getAllByRole('listitem')[2]!);
    expect(
      plain.getByText('زايرا / Zayra').nextElementSibling,
    ).toHaveTextContent('ZAYRA-PNK-M');
  });
});
