import { Inject, Injectable } from '@nestjs/common';
import { normalizeBrandStory, type BrandStory } from '@za/shared';
import { StoreContext } from '../../../../infrastructure/store/store-context.service';
import {
  BRAND_STORY_REPOSITORY,
  type BrandStoryRepository,
} from '../../domain/repositories/brand-story.repository';

export interface BrandStoryResult {
  /** The whole story: the default one until a story is first saved. */
  story: BrandStory;
  /** Null until someone first saves the story (the default is in use). */
  updatedAt: Date | null;
}

/** The brand story the homepage book tells — for the admin's Brand story page and for the homepage. */
@Injectable()
export class GetBrandStoryUseCase {
  constructor(
    @Inject(BRAND_STORY_REPOSITORY)
    private readonly repository: BrandStoryRepository,
    private readonly storeContext: StoreContext,
  ) {}

  async execute(): Promise<BrandStoryResult> {
    const storeId = await this.storeContext.getCurrentStoreId();
    const stored = await this.repository.find(storeId);
    return {
      story: normalizeBrandStory(stored?.story),
      updatedAt: stored?.updatedAt ?? null,
    };
  }
}
