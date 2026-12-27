import { formatCurrency } from '@za/shared';
import { cartTotal, type CartLineItem, type CartView } from '../types';

/** What a line costs, under what it would have cost when something is off it. */
export function LineTotal({
  item,
  currency,
}: {
  item: Pick<CartLineItem, 'lineTotal' | 'discount'>;
  currency?: string;
}) {
  const { lineTotal, discount = 0 } = item;
  if (discount === 0) return formatCurrency(lineTotal, { currency });
  return (
    <>
      <s className="block text-xs font-normal opacity-70">
        <span className="sr-only">Before the discount: </span>
        {formatCurrency(lineTotal, { currency })}
      </s>
      {formatCurrency(lineTotal - discount, { currency })}
    </>
  );
}

/** Under a cart's subtotal while something is off: how much, and what is left to pay. */
export function DiscountRows({
  cart,
  className,
}: {
  cart: CartView;
  /** Of each row. */
  className: string;
}) {
  if (!cart.discountTotal) return null;
  return (
    <>
      <DiscountRow cart={cart} className={className} />
      <div className={className}>
        <span>Total</span>
        <span>
          {formatCurrency(cartTotal(cart), { currency: cart.currencyCode })}
        </span>
      </div>
    </>
  );
}

export function DiscountRow({
  cart,
  className,
}: {
  cart: Pick<CartView, 'discountTotal' | 'currencyCode'>;
  className: string;
}) {
  if (!cart.discountTotal) return null;
  return (
    <div className={className}>
      <span>Discount</span>
      <span>
        −{formatCurrency(cart.discountTotal, { currency: cart.currencyCode })}
      </span>
    </div>
  );
}
