import { Type } from 'class-transformer';
import {
  IsArray,
  IsNotEmpty,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';

/** Long enough for a sentence or two; the product page shows it in full. */
export const COLOR_NOTE_MAX_LENGTH = 200;

export class ProductColorNoteEntryDto {
  @IsString()
  @IsNotEmpty()
  colorId!: string;

  /** Blank (or only spaces) means "no note for this color". */
  @IsString()
  @MaxLength(COLOR_NOTE_MAX_LENGTH)
  note!: string;
}

/** Fully replaces a product's color notes in one call; colors left out have no note. */
export class SetProductColorNotesDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ProductColorNoteEntryDto)
  notes!: ProductColorNoteEntryDto[];
}
