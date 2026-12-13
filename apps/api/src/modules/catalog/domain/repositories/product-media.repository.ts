import type { PhotoFraming } from '@za/shared';
import type { ProductMediaTypeValue } from '../constants/product-media-type.constants';

export const PRODUCT_MEDIA_REPOSITORY = Symbol('PRODUCT_MEDIA_REPOSITORY');

export interface ProductMediaItem {
  id: string;
  productId: string;
  type: ProductMediaTypeValue;
  url: string;
  altText: string | null;
  sortOrder: number;
  isCover: boolean;
  /** The color this image shows; null = shared by every color of the product. */
  colorId: string | null;
  /** How the photo sits in the storefront's frame; the default for a video. */
  framing: PhotoFraming;
}

export interface ProductMediaInput {
  type: ProductMediaTypeValue;
  url: string;
  altText: string | null;
  isCover: boolean;
  colorId: string | null;
  framing: PhotoFraming;
}

/**
 * No storeId parameter — per docs/v2/adr/0013, ProductMedia has no
 * independent unique business key and is always reached through an
 * already store-validated productId.
 */
export interface ProductMediaRepository {
  /** Fully replaces a product's media set + order in one call. */
  replaceForProduct(
    productId: string,
    media: ProductMediaInput[],
  ): Promise<void>;
  listByProduct(productId: string): Promise<ProductMediaItem[]>;
  /** The cover image of each of these products that has one, in one query. */
  listCoverImages(productIds: string[]): Promise<ProductMediaItem[]>;
}
