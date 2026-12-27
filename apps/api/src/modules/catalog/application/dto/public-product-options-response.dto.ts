import type { PublicProductOptions } from '../use-cases/list-public-product-options.use-case';

export class ProductOptionVariantDto {
  id!: string;
  colorId!: string | null;
  sizeId!: string | null;
  /** What the cart charges for it. */
  price!: string;
  /** Whether one can be bought now. */
  inStock!: boolean;
}

export class ProductOptionColorDto {
  id!: string;
  name!: string;
  hexCode!: string;
  /** The store's note on this color of the product, e.g. a later delivery. */
  note!: string | null;
}

export class ProductOptionSizeDto {
  id!: string;
  label!: string;
}

export class ProductOptionPhotoDto {
  url!: string;
  /** Null = shows every color. */
  colorId!: string | null;
}

/** A product with everything needed to pick a piece of it. */
export class PublicProductOptionsResponseDto {
  id!: string;
  name!: string;
  slug!: string;
  currency!: string;
  variants!: ProductOptionVariantDto[];
  colors!: ProductOptionColorDto[];
  sizes!: ProductOptionSizeDto[];
  photos!: ProductOptionPhotoDto[];

  static from(options: PublicProductOptions): PublicProductOptionsResponseDto {
    const { product } = options;
    const dto = new PublicProductOptionsResponseDto();
    dto.id = product.id;
    dto.name = product.name;
    dto.slug = product.slug.toString();
    dto.currency = product.price.currency;
    dto.variants = options.variants.map((variant) => ({
      id: variant.id,
      colorId: variant.colorId,
      sizeId: variant.sizeId,
      price: variant.price.toDecimalString(),
      inStock: variant.inStock,
    }));
    dto.colors = options.colors.map((color) => ({
      id: color.id,
      name: color.name,
      hexCode: color.hexCode,
      note:
        options.colorNotes.find((item) => item.colorId === color.id)?.note ??
        null,
    }));
    dto.sizes = options.sizes;
    dto.photos = options.photos;
    return dto;
  }
}
