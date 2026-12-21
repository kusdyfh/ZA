import { Inject, Injectable } from '@nestjs/common';
import { brandStoryProblems, normalizeBrandStory } from '@za/shared';
import { StoreContext } from '../../../../infrastructure/store/store-context.service';
import { BrandStoryInvalidError } from '../../domain/errors/cms.errors';
import {
  BRAND_STORY_REPOSITORY,
  type BrandStoryRepository,
} from '../../domain/repositories/brand-story.repository';
import type { BrandStoryResult } from './get-brand-story.use-case';

/**
 * Replaces the store's brand story with the one sent, tidied as it will be
 * shown: a required text left empty takes its default, an optional one stays
 * empty (and the book leaves it out). A story with no page, an empty page or
 * a text over its limit is turned away whole, naming each problem.
 */
@Injectable()
export class UpdateBrandStoryUseCase {
  constructor(
    @Inject(BRAND_STORY_REPOSITORY)
    private readonly repository: BrandStoryRepository,
    private readonly storeContext: StoreContext,
  ) {}

  async execute(input: Record<string, unknown>): Promise<BrandStoryResult> {
    const problems = brandStoryProblems(input);
    if (problems.length > 0) {
      throw new BrandStoryInvalidError(problems);
    }
    const storeId = await this.storeContext.getCurrentStoreId();
    const saved = await this.repository.save(
      storeId,
      normalizeBrandStory(input),
    );
    return {
      story: normalizeBrandStory(saved.story),
      updatedAt: saved.updatedAt,
    };
  }
}
