import type { PhotoFraming } from '@za/shared';
import type { Product } from '../../domain/entities/product.entity';
import type { ProductPlacementValue } from '../../domain/constants/product-placement.constants';

export class ProductResponseDto {
  id!: string;
  name!: string;
  slug!: string;
  sku!: string;
  shortDescription!: string | null;
  description!: string | null;
  status!: string;
  price!: string;
  discountPrice!: string | null;
  currency!: string;
  categoryId!: string;
  brandId!: string | null;
  isFeatured!: boolean;
  isBestSeller!: boolean;
  isNewArrival!: boolean;
  isGiftBox!: boolean;
  placements!: ProductPlacementValue[];
  isVisibleInCatalog!: boolean;
  metaTitle!: string | null;
  metaDescription!: string | null;
  ogImageUrl!: string | null;
  /**
   * How the photo above sits in the storefront's frame (the framing staff
   * gave the cover image). Sent by the storefront's catalog routes only;
   * absent elsewhere.
   */
  ogImageFraming?: PhotoFraming;

  static fromDomain(product: Product): ProductResponseDto {
    const dto = new ProductResponseDto();
    dto.id = product.id;
    dto.name = product.name;
    dto.slug = product.slug.toString();
    dto.sku = product.sku;
    dto.shortDescription = product.shortDescription;
    dto.description = product.description;
    dto.status = product.status;
    dto.price = product.price.toDecimalString();
    dto.discountPrice = product.discountPrice?.toDecimalString() ?? null;
    dto.currency = product.price.currency;
    dto.categoryId = product.categoryId;
    dto.brandId = product.brandId;
    dto.isFeatured = product.isFeatured;
    dto.isBestSeller = product.isBestSeller;
    dto.isNewArrival = product.isNewArrival;
    dto.isGiftBox = product.isGiftBox;
    dto.placements = product.placements;
    dto.isVisibleInCatalog = product.isVisibleInCatalog();
    dto.metaTitle = product.seo.metaTitle;
    dto.metaDescription = product.seo.metaDescription;
    dto.ogImageUrl = product.seo.ogImageUrl;
    return dto;
  }
}
