import type { PhotoFraming } from '@za/shared';
import type { ProductMediaItem } from '../../domain/repositories/product-media.repository';

export class ProductMediaResponseDto {
  id!: string;
  type!: string;
  url!: string;
  altText!: string | null;
  sortOrder!: number;
  isCover!: boolean;
  colorId!: string | null;
  /** How the photo sits in the storefront's frame. */
  framing!: PhotoFraming;

  static fromItem(item: ProductMediaItem): ProductMediaResponseDto {
    const dto = new ProductMediaResponseDto();
    dto.id = item.id;
    dto.type = item.type;
    dto.url = item.url;
    dto.altText = item.altText;
    dto.sortOrder = item.sortOrder;
    dto.isCover = item.isCover;
    dto.colorId = item.colorId;
    dto.framing = { ...item.framing };
    return dto;
  }
}
