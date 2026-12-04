import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsNumber, IsOptional, IsString, ValidateNested } from 'class-validator';

/**
 * One row of a product's variant set. Only shapes are checked here; the
 * business rules (a SKU is required, no repeats, no duplicate color+size,
 * a positive price override...) are checked by SyncProductVariantsUseCase,
 * which reports every problem at once with the row it is about.
 */
export class SyncProductVariantItemDto {
  @IsString()
  @IsOptional()
  id?: string;

  @IsString()
  sku!: string;

  @IsString()
  @IsOptional()
  barcode?: string | null;

  @IsString()
  @IsOptional()
  colorId?: string | null;

  @IsString()
  @IsOptional()
  sizeId?: string | null;

  @IsNumber()
  @IsOptional()
  priceOverride?: number | null;
}

export class SyncProductVariantsDto {
  @IsArray()
  @ArrayMaxSize(200)
  @ValidateNested({ each: true })
  @Type(() => SyncProductVariantItemDto)
  variants!: SyncProductVariantItemDto[];
}
