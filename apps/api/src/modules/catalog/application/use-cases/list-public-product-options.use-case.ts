import { Inject, Injectable } from '@nestjs/common';
import { StoreContext } from '../../../../infrastructure/store/store-context.service';
import { PRODUCT_STATUS } from '../../domain/constants/product-status.constants';
import type { ProductPlacementValue } from '../../domain/constants/product-placement.constants';
import type { Product } from '../../domain/entities/product.entity';
import {
  PRODUCT_REPOSITORY,
  type ProductRepository,
} from '../../domain/repositories/product.repository';
import {
  PRODUCT_OPTIONS_REPOSITORY,
  type ProductOptions,
  type ProductOptionsRepository,
} from '../../domain/repositories/product-options.repository';
import type { Money } from '../../domain/value-objects/money.vo';

export interface ListPublicProductOptionsInput {
  placement: ProductPlacementValue;
  limit: number;
}

export interface PublicProductOptions extends Omit<
  ProductOptions,
  'productId' | 'variants'
> {
  product: Product;
  /** Each with the price the cart charges for it. */
  variants: Array<{
    id: string;
    colorId: string | null;
    sizeId: string | null;
    price: Money;
    inStock: boolean;
  }>;
}

/**
 * The products staff placed in a homepage section, each with what a shopper
 * needs to pick a piece of it right there: colors, sizes, photos, the note
 * on a color and every variant's price. Newest product first, like every
 * other list of a placement.
 *
 * A product without variants can't be bought, so it is left out and the next
 * one takes its place.
 */
@Injectable()
export class ListPublicProductOptionsUseCase {
  constructor(
    @Inject(PRODUCT_REPOSITORY) private readonly products: ProductRepository,
    @Inject(PRODUCT_OPTIONS_REPOSITORY)
    private readonly options: ProductOptionsRepository,
    private readonly storeContext: StoreContext,
  ) {}

  async execute(
    input: ListPublicProductOptionsInput,
  ): Promise<PublicProductOptions[]> {
    const storeId = await this.storeContext.getCurrentStoreId();
    const products = await this.products.list(storeId, {
      status: PRODUCT_STATUS.ACTIVE,
      placement: input.placement,
    });
    const found = new Map(
      (
        await this.options.listByProducts(
          storeId,
          products.map((product) => product.id),
        )
      ).map((options) => [options.productId, options]),
    );

    const result: PublicProductOptions[] = [];
    for (const product of products) {
      if (result.length === input.limit) break;
      const options = found.get(product.id);
      if (!options || options.variants.length === 0) continue;
      const { colors, sizes, photos, colorNotes } = options;
      result.push({
        product,
        variants: options.variants.map(({ priceOverride, ...variant }) => ({
          ...variant,
          // The same rule as the cart (GetCartUseCase), so the price shown is the price paid.
          price: priceOverride ?? product.discountPrice ?? product.price,
        })),
        colors,
        sizes,
        photos,
        colorNotes,
      });
    }
    return result;
  }
}
