import { render, screen } from '@testing-library/react';
import type { CartView } from '../types';
import { DiscountRows, LineTotal } from './discounts';

/** What it says, with plain spaces between a currency and its amount. */
const said = (container: HTMLElement) =>
  container.textContent?.replace(/\u00a0/g, ' ');

describe('LineTotal', () => {
  it('shows what a line costs under what it would have', () => {
    const { container } = render(
      <LineTotal item={{ lineTotal: 25_000, discount: 5000 }} currency="IQD" />,
    );
    expect(said(container)).toBe('Before the discount: IQD 25,000IQD 20,000');
  });

  it.each([{ lineTotal: 25_000, discount: 0 }, { lineTotal: 25_000 }])(
    'is one price when nothing comes off (%o)',
    (item) => {
      const { container } = render(<LineTotal item={item} currency="IQD" />);
      expect(said(container)).toBe('IQD 25,000');
    },
  );
});

describe('DiscountRows', () => {
  const cart: CartView = {
    guestToken: 'cart-1',
    currencyCode: 'IQD',
    items: [],
    subtotal: 85_000,
    discountTotal: 5000,
    total: 80_000,
  };

  it('says how much is off, and what is left to pay', () => {
    render(<DiscountRows cart={cart} className="row" />);
    const rowOf = (label: string) => screen.getByText(label).parentElement!;
    expect(said(rowOf('Discount'))).toBe('Discount−IQD 5,000');
    expect(said(rowOf('Total'))).toBe('TotalIQD 80,000');
  });

  it.each([
    ['nothing is off', { ...cart, discountTotal: 0, total: 85_000 }],
    [
      'the API is older than the discounts',
      { ...cart, discountTotal: undefined, total: undefined },
    ],
  ])('isn’t there when %s', (_, plain) => {
    const { container } = render(<DiscountRows cart={plain} className="row" />);
    expect(container).toBeEmptyDOMElement();
  });
});
