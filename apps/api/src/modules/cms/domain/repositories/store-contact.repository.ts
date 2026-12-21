import type { StoreContact } from '@za/shared';

export const STORE_CONTACT_REPOSITORY = Symbol('STORE_CONTACT_REPOSITORY');

/** What is stored for a store: the raw JSON document (normalized by the caller) and when it was last saved. */
export interface StoredStoreContact {
  contact: unknown;
  updatedAt: Date;
}

export interface StoreContactRepository {
  find(storeId: string): Promise<StoredStoreContact | null>;
  /** Creates the store's row the first time, replaces the whole document after that. */
  save(storeId: string, contact: StoreContact): Promise<StoredStoreContact>;
}
