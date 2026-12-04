import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';

export class StockLevelsQueryDto {
  @IsArray()
  @ArrayMaxSize(200)
  @IsString({ each: true })
  variantIds!: string[];

  @IsString()
  @IsOptional()
  warehouseId?: string;
}

export class StockLevelItemDto {
  @IsString()
  @IsNotEmpty()
  variantId!: string;

  /** The on-hand count wanted afterwards. Whole numbers of 0 or more; checked per row by SetStockLevelsUseCase. */
  @IsInt()
  quantity!: number;
}

export class SetStockLevelsDto {
  @IsString()
  @IsOptional()
  warehouseId?: string;

  @IsString()
  @IsOptional()
  note?: string;

  @IsArray()
  @ArrayMaxSize(200)
  @ValidateNested({ each: true })
  @Type(() => StockLevelItemDto)
  items!: StockLevelItemDto[];
}
