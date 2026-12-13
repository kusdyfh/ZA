import type { StoreFonts } from '@za/shared';

export const STORE_FONTS_REPOSITORY = Symbol('STORE_FONTS_REPOSITORY');

/** What is stored for a store: the raw JSON document (normalized by the caller) and when it was last saved. */
export interface StoredStoreFonts {
  fonts: unknown;
  updatedAt: Date;
}

export interface StoreFontsRepository {
  find(storeId: string): Promise<StoredStoreFonts | null>;
  /** Creates the store's row the first time, replaces the whole document after that. */
  save(storeId: string, fonts: Partial<StoreFonts>): Promise<StoredStoreFonts>;
}
