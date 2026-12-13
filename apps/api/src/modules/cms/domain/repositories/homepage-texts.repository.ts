import type { HomepageTexts } from '@za/shared';

export const HOMEPAGE_TEXTS_REPOSITORY = Symbol('HOMEPAGE_TEXTS_REPOSITORY');

/** What is stored for a store: the raw JSON document (normalized by the caller) and when it was last saved. */
export interface StoredHomepageTexts {
  texts: unknown;
  updatedAt: Date;
}

export interface HomepageTextsRepository {
  find(storeId: string): Promise<StoredHomepageTexts | null>;
  /** Creates the store's row the first time, replaces the whole document after that. */
  save(
    storeId: string,
    texts: Partial<HomepageTexts>,
  ): Promise<StoredHomepageTexts>;
}
