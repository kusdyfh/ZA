import { ApiProperty } from '@nestjs/swagger';
import { IsObject } from 'class-validator';
import { DEFAULT_BRAND_STORY } from '@za/shared';

/** The whole brand story, sent on each save (see @za/shared's brand-story.ts for its fields and limits). */
export class UpdateBrandStoryDto {
  @ApiProperty({
    type: 'object',
    additionalProperties: true,
    example: DEFAULT_BRAND_STORY,
    description:
      'enabled, the texts around the story (eyebrow, title, coverTitle, coverSubtitle, coverHint, insideCover, quote, quoteBy, endTitle, shopButton, readAgain) and pages: [{ eyebrow, title, text }], 1 to 12 of them. coverTitle, coverHint and readAgain left empty take their default; any other text left empty is not shown.',
  })
  @IsObject()
  story!: Record<string, unknown>;
}
