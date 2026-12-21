import { ApiProperty } from '@nestjs/swagger';
import type { BrandStory } from '@za/shared';
import type { BrandStoryResult } from '../use-cases/get-brand-story.use-case';

const STORY_SCHEMA = {
  type: 'object',
  additionalProperties: true,
  description:
    'The whole story: the default one until a story is first saved. Empty texts are not shown.',
} as const;

/** What the storefront reads: the story only. */
export class PublicBrandStoryResponseDto {
  @ApiProperty(STORY_SCHEMA)
  story!: BrandStory;

  static fromResult(
    this: void,
    result: BrandStoryResult,
  ): PublicBrandStoryResponseDto {
    return Object.assign(new PublicBrandStoryResponseDto(), {
      story: result.story,
    });
  }
}

/** What the admin's Brand story page reads: the story and when it was last saved. */
export class BrandStoryResponseDto {
  @ApiProperty(STORY_SCHEMA)
  story!: BrandStory;

  @ApiProperty({
    nullable: true,
    description: 'Null while the default story is in use (never saved).',
  })
  updatedAt!: string | null;

  static fromResult(
    this: void,
    result: BrandStoryResult,
  ): BrandStoryResponseDto {
    return Object.assign(new BrandStoryResponseDto(), {
      story: result.story,
      updatedAt: result.updatedAt ? result.updatedAt.toISOString() : null,
    });
  }
}
