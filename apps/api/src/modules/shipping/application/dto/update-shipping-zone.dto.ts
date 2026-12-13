import {
  ArrayNotEmpty,
  IsArray,
  IsBoolean,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  Min,
} from 'class-validator';

export class UpdateShippingZoneDto {
  @IsString()
  @IsNotEmpty()
  @IsOptional()
  name?: string;

  /** Any common spelling (Arabic or English); saved under the checkout's names. */
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  @IsOptional()
  governorates?: string[];

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  /** The zone's delivery fee (IQD). Left out, the zone's rates stay as they are. */
  @IsNumber()
  @Min(0)
  @IsOptional()
  fee?: number;

  /** Orders at or above this (after discounts) ship free. With `fee`, left out or null means never. */
  @IsNumber()
  @IsPositive()
  @IsOptional()
  freeShippingThreshold?: number | null;
}
