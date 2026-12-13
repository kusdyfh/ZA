import {
  ArrayNotEmpty,
  IsArray,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  Min,
} from 'class-validator';

export class CreateShippingZoneDto {
  @IsString()
  @IsNotEmpty()
  name!: string;

  /** Any common spelling (Arabic or English); saved under the checkout's names. */
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  governorates!: string[];

  /** The zone's delivery fee (IQD). Given, the zone can take orders right away. */
  @IsNumber()
  @Min(0)
  @IsOptional()
  fee?: number;

  /** Orders at or above this (after discounts) ship free. Only used with `fee`. */
  @IsNumber()
  @IsPositive()
  @IsOptional()
  freeShippingThreshold?: number | null;
}
