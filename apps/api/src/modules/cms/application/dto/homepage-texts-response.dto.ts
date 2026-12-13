import { ApiProperty } from '@nestjs/swagger';
import type { HomepageTexts } from '@za/shared';
import type { HomepageTextsResult } from '../use-cases/get-homepage-texts.use-case';

const TEXTS_SCHEMA = {
  type: 'object',
  additionalProperties: { type: 'string' },
  description: 'Every field key → its text (the default where none was saved).',
} as const;

/** What the storefront reads: the texts only. */
export class PublicHomepageTextsResponseDto {
  @ApiProperty(TEXTS_SCHEMA)
  texts!: HomepageTexts;

  static fromResult(
    this: void,
    result: HomepageTextsResult,
  ): PublicHomepageTextsResponseDto {
    return Object.assign(new PublicHomepageTextsResponseDto(), {
      texts: result.texts,
    });
  }
}

/** What the admin's editor reads: the texts and when they were last saved. */
export class HomepageTextsResponseDto {
  @ApiProperty(TEXTS_SCHEMA)
  texts!: HomepageTexts;

  @ApiProperty({
    nullable: true,
    description: 'Null while the defaults are in use (never saved).',
  })
  updatedAt!: string | null;

  static fromResult(
    this: void,
    result: HomepageTextsResult,
  ): HomepageTextsResponseDto {
    return Object.assign(new HomepageTextsResponseDto(), {
      texts: result.texts,
      updatedAt: result.updatedAt ? result.updatedAt.toISOString() : null,
    });
  }
}
