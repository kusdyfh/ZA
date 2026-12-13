import { Inject, Injectable } from '@nestjs/common';
import { clampPhotoFraming, DEFAULT_PHOTO_FRAMING } from '@za/shared';
import { StoreContext } from '../../../../infrastructure/store/store-context.service';
import {
  PRODUCT_MEDIA_REPOSITORY,
  type ProductMediaInput,
  type ProductMediaRepository,
} from '../../domain/repositories/product-media.repository';
import {
  PRODUCT_REPOSITORY,
  type ProductRepository,
} from '../../domain/repositories/product.repository';
import {
  COLOR_REPOSITORY,
  type ColorRepository,
} from '../../domain/repositories/color.repository';
import {
  PRODUCT_VARIANT_REPOSITORY,
  type ProductVariantRepository,
} from '../../domain/repositories/product-variant.repository';
import { ProductPolicy } from '../../domain/policies/product-policy';
import { PRODUCT_MEDIA_TYPE } from '../../domain/constants/product-media-type.constants';
import { SeoMetadata } from '../../domain/value-objects/seo-metadata.vo';
import {
  ColorNotFoundError,
  MediaColorNotOnProductError,
  ProductNotFoundError,
} from '../../domain/errors/catalog.errors';

export interface SetProductMediaInput {
  productId: string;
  media: ProductMediaInput[];
}

/**
 * Fully replaces a product's media set + order in one call, matching
 * the "drag-to-reorder" UI (docs/product/03-PRODUCTS.md). Validates the
 * whole set via ProductPolicy before writing anything: at most one
 * cover, cover must be an image, every image has alt text, and — if the
 * product is currently Active — the new set must still include a cover.
 * An entry may name the `colorId` it shows (the storefront gallery filters
 * on it); every referenced color must exist in the current store and be
 * one of the product's own variant colors — an image for a color the
 * product isn't sold in would never be shown, so it is a mistake. Each
 * image's framing (its zoom and shift in the storefront's frame) is kept
 * within @za/shared's limits; a video never has one. Also
 * keeps `Product.seo.ogImageUrl` synced to the cover image per
 * docs/product/03-PRODUCTS.md §SEO ("defaults to the primary product
 * image") — list/grid views only carry `ogImageUrl`, not the full media
 * set, so this is what actually makes a product's photo show up there.
 */
@Injectable()
export class SetProductMediaUseCase {
  constructor(
    @Inject(PRODUCT_MEDIA_REPOSITORY)
    private readonly media: ProductMediaRepository,
    @Inject(PRODUCT_REPOSITORY) private readonly products: ProductRepository,
    @Inject(COLOR_REPOSITORY) private readonly colors: ColorRepository,
    @Inject(PRODUCT_VARIANT_REPOSITORY)
    private readonly variants: ProductVariantRepository,
    private readonly storeContext: StoreContext,
  ) {}

  async execute(input: SetProductMediaInput): Promise<void> {
    const storeId = await this.storeContext.getCurrentStoreId();
    const product = await this.products.findById(storeId, input.productId);
    if (!product) {
      throw new ProductNotFoundError(input.productId);
    }

    const media = input.media.map((item) => ({
      ...item,
      framing:
        item.type === PRODUCT_MEDIA_TYPE.IMAGE
          ? clampPhotoFraming(item.framing)
          : { ...DEFAULT_PHOTO_FRAMING },
    }));

    ProductPolicy.validateMediaSet(media);
    ProductPolicy.assertActiveProductKeepsCoverImage(product, media);

    const colorIds = [
      ...new Set(
        media
          .map((item) => item.colorId)
          .filter((id): id is string => id !== null),
      ),
    ];
    for (const colorId of colorIds) {
      if (!(await this.colors.findById(storeId, colorId))) {
        throw new ColorNotFoundError(colorId);
      }
    }
    if (colorIds.length > 0) {
      const productColors = new Set(
        (await this.variants.listByProduct(storeId, product.id)).map(
          (variant) => variant.colorId,
        ),
      );
      const stray = colorIds.find((colorId) => !productColors.has(colorId));
      if (stray) {
        throw new MediaColorNotOnProductError(stray);
      }
    }

    await this.media.replaceForProduct(input.productId, media);

    const coverImage = media.find(
      (item) => item.isCover && item.type === PRODUCT_MEDIA_TYPE.IMAGE,
    );
    const ogImageUrl = coverImage?.url ?? null;
    if (ogImageUrl !== product.seo.ogImageUrl) {
      product.updateSeo(
        SeoMetadata.create({
          metaTitle: product.seo.metaTitle,
          metaDescription: product.seo.metaDescription,
          ogImageUrl,
        }),
      );
      await this.products.save(product);
    }
  }
}
