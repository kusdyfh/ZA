import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import CartPage from './page';
import { useCartQuery } from '@/features/cart/api';
import type { CartLineItem } from '@/features/cart/types';

const removeMock = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn() }),
}));
jest.mock('@/lib/auth/auth-context', () => ({
  useCustomerAuth: () => ({ isAuthenticated: false }),
}));
jest.mock('@/lib/cart/use-cart-token', () => ({
  useCartToken: () => 'guest-token',
}));
jest.mock('@/features/cart/api', () => ({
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
const NAVY_L: CartLineItem = {
  ...PINK_M,
  variantId: 'zayra-navy-l',
  sku: 'ZAYRA-NVY-L',
  colorName: 'نيلي',
  colorHex: '#121759',
  sizeLabel: 'L',
};

function cartHolds(...items: CartLineItem[]) {
  (useCartQuery as jest.Mock).mockReturnValue({
    data: { items, subtotal: 120000, currencyCode: 'IQD' },
    isLoading: false,
  });
}

describe('CartPage', () => {
  beforeEach(() => removeMock.mockClear());

  it('tells two colors of one product apart', async () => {
    cartHolds(PINK_M, NAVY_L);
    render(<CartPage />);

    const lines = screen.getAllByRole('listitem');
    expect(lines).toHaveLength(2);
    [PINK_M, NAVY_L].forEach((item, index) => {
      const line = within(lines[index]!);
      const color = line.getByText(item.colorName!);
      // Written by staff, often in Arabic, so it takes its own direction.
      expect(color).toHaveAttribute('dir', 'auto');
      expect(color.previousElementSibling).toHaveStyle({
        backgroundColor: item.colorHex!,
      });
      expect(line.getByText(item.sizeLabel!)).toHaveAttribute('dir', 'auto');
    });

    await userEvent.click(
      screen.getByRole('button', { name: 'Remove زايرا / Zayra, نيلي, L' }),
    );
    expect(removeMock).toHaveBeenCalledWith({ variantId: 'zayra-navy-l' });
  });

  it.each([
    ['has none', { colorName: null, colorHex: null, sizeLabel: null }],
    [
      'comes from an API that does not send them yet',
      { colorName: undefined, colorHex: undefined, sizeLabel: undefined },
    ],
  ])('leaves out the color and size when the line %s', (_case, options) => {
    cartHolds({ ...PINK_M, ...options });
    render(<CartPage />);

    // The product's name is followed by its SKU, as before.
    expect(
      screen.getByText('زايرا / Zayra').nextElementSibling,
    ).toHaveTextContent('ZAYRA-PNK-M');
    expect(
      screen.getByRole('button', { name: 'Remove زايرا / Zayra' }),
    ).toBeInTheDocument();
  });
});
