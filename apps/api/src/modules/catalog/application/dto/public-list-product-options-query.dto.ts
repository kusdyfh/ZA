import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';
import {
  PRODUCT_PLACEMENTS,
  type ProductPlacementValue,
} from '../../domain/constants/product-placement.constants';

export class PublicListProductOptionsQueryDto {
  /** The homepage section whose products to list — see ProductPlacement. */
  @IsIn(PRODUCT_PLACEMENTS)
  placement!: ProductPlacementValue;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(20)
  limit = 10;
}
