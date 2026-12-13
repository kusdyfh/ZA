import { Inject, Injectable } from '@nestjs/common';
import type { PhotoFraming } from '@za/shared';
import {
  PRODUCT_MEDIA_REPOSITORY,
  type ProductMediaRepository,
} from '../../domain/repositories/product-media.repository';

/** A product as a list shows it: its id and its photo (`ogImageUrl`). */
export interface ProductCardPhoto {
  id: string;
  ogImageUrl: string | null;
}

/**
 * How each product's photo sits in the storefront's frame, for product
 * lists. Lists show a product by its `ogImageUrl` (ADR 0021), the cover
 * image that SetProductMediaUseCase keeps it in step with, and carry no
 * media. So the framing staff gave the cover is looked up here, for a whole
 * list in one query. A product whose `ogImageUrl` is not its cover image (set
 * by hand) has no framing in the map, and its photo shows whole.
 */
@Injectable()
export class GetCardPhotoFramingsUseCase {
  constructor(
    @Inject(PRODUCT_MEDIA_REPOSITORY)
    private readonly media: ProductMediaRepository,
  ) {}

  async execute(
    products: readonly ProductCardPhoto[],
  ): Promise<Map<string, PhotoFraming>> {
    const withPhoto = products.filter((product) => product.ogImageUrl);
    const framings = new Map<string, PhotoFraming>();
    if (withPhoto.length === 0) return framings;

    const covers = await this.media.listCoverImages([
      ...new Set(withPhoto.map((product) => product.id)),
    ]);
    for (const product of withPhoto) {
      const cover = covers.find(
        (item) =>
          item.productId === product.id && item.url === product.ogImageUrl,
      );
      if (cover) framings.set(product.id, cover.framing);
    }
    return framings;
  }
}
