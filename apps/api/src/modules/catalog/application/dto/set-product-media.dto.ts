import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  IsUrl,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import {
  PHOTO_OFFSET_LIMIT,
  PHOTO_ZOOM_MAX,
  PHOTO_ZOOM_MIN,
  type PhotoFraming,
} from '@za/shared';
import {
  PRODUCT_MEDIA_TYPE,
  type ProductMediaTypeValue,
} from '../../domain/constants/product-media-type.constants';

/** How a photo sits in the storefront's frame — see `PhotoFraming` in @za/shared. */
export class PhotoFramingDto implements PhotoFraming {
  @IsNumber({ allowNaN: false, allowInfinity: false })
  @Min(PHOTO_ZOOM_MIN)
  @Max(PHOTO_ZOOM_MAX)
  zoom!: number;

  @IsNumber({ allowNaN: false, allowInfinity: false })
  @Min(-PHOTO_OFFSET_LIMIT)
  @Max(PHOTO_OFFSET_LIMIT)
  offsetX!: number;

  @IsNumber({ allowNaN: false, allowInfinity: false })
  @Min(-PHOTO_OFFSET_LIMIT)
  @Max(PHOTO_OFFSET_LIMIT)
  offsetY!: number;
}

export class ProductMediaEntryDto {
  @IsIn(Object.values(PRODUCT_MEDIA_TYPE))
  type!: ProductMediaTypeValue;

  @IsUrl({ require_tld: false })
  url!: string;

  @IsString()
  @IsOptional()
  altText?: string;

  @IsBoolean()
  isCover!: boolean;

  /** Optional: the color this image shows. Omit (or null) for an image shared by every color. */
  @IsString()
  @IsOptional()
  colorId?: string | null;

  /** Optional: how the photo sits in its frame. Omit to show the whole photo. */
  @ValidateNested()
  @Type(() => PhotoFramingDto)
  @IsOptional()
  framing?: PhotoFramingDto;
}

/** Fully replaces a product's media set + order in one call. */
export class SetProductMediaDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ProductMediaEntryDto)
  media!: ProductMediaEntryDto[];
}
