import type { BrandStory } from '@za/shared';

export const BRAND_STORY_REPOSITORY = Symbol('BRAND_STORY_REPOSITORY');

/** What is stored for a store: the raw JSON document (normalized by the caller) and when it was last saved. */
export interface StoredBrandStory {
  story: unknown;
  updatedAt: Date;
}

export interface BrandStoryRepository {
  find(storeId: string): Promise<StoredBrandStory | null>;
  /** Creates the store's row the first time, replaces the whole story after that. */
  save(storeId: string, story: BrandStory): Promise<StoredBrandStory>;
}
