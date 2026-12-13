import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsObject, ValidateNested } from 'class-validator';
import {
  ARABIC_FONT_CHOICES,
  DEFAULT_STORE_FONTS,
  type ArabicFontId,
} from '@za/shared';

/** One Arabic font per role; each must be one of the fonts offered for that role. */
export class StoreFontsDto {
  @ApiProperty({
    enum: [...ARABIC_FONT_CHOICES.display],
    example: DEFAULT_STORE_FONTS.display,
    description: 'The Arabic font for headings, beside Fraunces.',
  })
  @IsIn([...ARABIC_FONT_CHOICES.display])
  display!: ArabicFontId;

  @ApiProperty({
    enum: [...ARABIC_FONT_CHOICES.body],
    example: DEFAULT_STORE_FONTS.body,
    description:
      'The Arabic font for all other text (paragraphs, buttons, prices), beside Nunito Sans.',
  })
  @IsIn([...ARABIC_FONT_CHOICES.body])
  body!: ArabicFontId;

  @ApiProperty({
    enum: [...ARABIC_FONT_CHOICES.script],
    example: DEFAULT_STORE_FONTS.script,
    description: 'The Arabic font for the handwritten touches, beside Caveat.',
  })
  @IsIn([...ARABIC_FONT_CHOICES.script])
  script!: ArabicFontId;
}

/** The whole choice: every role is sent on each save. */
export class UpdateStoreFontsDto {
  @ApiProperty({ type: StoreFontsDto })
  @IsObject()
  @ValidateNested()
  @Type(() => StoreFontsDto)
  fonts!: StoreFontsDto;
}
