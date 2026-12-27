import type { DollSettings } from '@za/shared';

export const DOLL_SETTINGS_REPOSITORY = Symbol('DOLL_SETTINGS_REPOSITORY');

/** What is stored for a store: the raw JSON document (normalized by the caller) and when it was last saved. */
export interface StoredDollSettings {
  settings: unknown;
  updatedAt: Date;
}

export interface DollSettingsRepository {
  find(storeId: string): Promise<StoredDollSettings | null>;
  /** Creates the store's row the first time, replaces all of it after that. */
  save(storeId: string, settings: DollSettings): Promise<StoredDollSettings>;
}
