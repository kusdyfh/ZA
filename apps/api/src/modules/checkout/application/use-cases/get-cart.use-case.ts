import { Inject, Injectable } from '@nestjs/common';
import { StoreContext } from '../../../../infrastructure/store/store-context.service';
import {
  CART_REPOSITORY,
  type CartRepository,
} from '../../domain/repositories/cart.repository';
import {
  PRODUCT_VARIANT_REPOSITORY,
  type ProductVariantRepository,
} from '../../../catalog/domain/repositories/product-variant.repository';
import {
  PRODUCT_REPOSITORY,
  type ProductRepository,
} from '../../../catalog/domain/repositories/product.repository';
import {
  DollDiscountService,
  type PricedLine,
} from '../../../dolls/application/doll-discount.service';
import { ListColorsUseCase } from '../../../catalog/application/use-cases/list-colors.use-case';
import { ListSizesUseCase } from '../../../catalog/application/use-cases/list-sizes.use-case';

export interface CartItemView {
  variantId: string;
  productName: string;
  sku: string;
  /** What tells two lines of one product apart; null when the variant has none. */
  colorName: string | null;
  colorHex: string | null;
  sizeLabel: string | null;
  unitPrice: number;
  quantity: number;
  /** Before any discount. */
  lineTotal: number;
  /** What comes off this line: a doll bought with a scrub costs less. */
  discount: number;
}

export interface CartView {
  guestToken: string;
  items: CartItemView[];
  subtotal: number;
  /** All of the lines' discounts together. */
  discountTotal: number;
  /** What the items cost, before delivery. */
  total: number;
  /** As many more dolls would cost less, for the scrubs already here. */
  scrubsWithoutDoll: number;
  currencyCode: string;
}

export interface GetCartInput {
  guestToken: string;
}

/**
 * Live pricing, unlike an Order — a cart is never a historical snapshot,
 * so its display always reflects the catalog's current state. Resolves
 * each item's variant/product one at a time (N+1); acceptable at this
 * codebase's scale, same disclosed tradeoff as Inventory's
 * `ListLowStockVariantsUseCase`. The store's colors and sizes are short
 * lists, so those are read once for the whole cart.
 */
@Injectable()
export class GetCartUseCase {
  constructor(
    @Inject(CART_REPOSITORY) private readonly carts: CartRepository,
    @Inject(PRODUCT_VARIANT_REPOSITORY)
    private readonly productVariants: ProductVariantRepository,
    @Inject(PRODUCT_REPOSITORY) private readonly products: ProductRepository,
    private readonly listColors: ListColorsUseCase,
    private readonly listSizes: ListSizesUseCase,
    private readonly storeContext: StoreContext,
    private readonly dollDiscount: DollDiscountService,
  ) {}

  async execute(input: GetCartInput): Promise<CartView> {
    const storeId = await this.storeContext.getCurrentStoreId();
    const cart = await this.carts.findOrCreateByToken(
      storeId,
      input.guestToken,
    );
    // Every page of the site reads the cart, so an empty one reads nothing more.
    const [colors, sizes] =
      cart.items.length > 0
        ? await Promise.all([
            this.listColors.execute(),
            this.listSizes.execute(),
          ])
        : [[], []];

    const items: Array<Omit<CartItemView, 'discount'>> = [];
    const pricedLines: PricedLine[] = [];
    let currencyCode = 'IQD';

    for (const item of cart.items) {
      const variant = await this.productVariants.findById(
        storeId,
        item.variantId,
      );
      if (!variant) {
        continue;
      }
      const product = await this.products.findById(storeId, variant.productId);
      if (!product) {
        continue;
      }

      const effectivePrice =
        variant.priceOverride ?? product.discountPrice ?? product.price;
      currencyCode = effectivePrice.currency;
      const unitPrice = effectivePrice.toNumber();
      const lineTotal = Math.round(unitPrice * item.quantity * 100) / 100;
      const color = colors.find(({ id }) => id === variant.colorId);
      const size = sizes.find(({ id }) => id === variant.sizeId);

      items.push({
        variantId: variant.id,
        productName: product.name,
        sku: variant.sku,
        colorName: color?.name ?? null,
        colorHex: color?.hexCode ?? null,
        sizeLabel: size?.label ?? null,
        unitPrice,
        quantity: item.quantity,
        lineTotal,
      });
      pricedLines.push({ product, unitPrice, quantity: item.quantity });
    }

    const subtotal =
      Math.round(items.reduce((sum, item) => sum + item.lineTotal, 0) * 100) /
      100;

    const {
      total: discountTotal,
      perLine,
      scrubsWithoutDoll,
    } = await this.dollDiscount.on(pricedLines);

    return {
      guestToken: cart.guestToken,
      items: items.map((item, index) => ({
        ...item,
        discount: perLine[index]!,
      })),
      subtotal,
      discountTotal,
      total: Math.round((subtotal - discountTotal) * 100) / 100,
      scrubsWithoutDoll,
      currencyCode,
    };
  }
}
