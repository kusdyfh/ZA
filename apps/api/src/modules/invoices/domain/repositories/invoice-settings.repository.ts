import type { InvoiceSettings } from '../invoice-settings';

export const INVOICE_SETTINGS_REPOSITORY = Symbol(
  'INVOICE_SETTINGS_REPOSITORY',
);

/** What is stored for a store: the raw JSON document (normalized by the caller) and when it was last saved. */
export interface StoredInvoiceSettings {
  settings: unknown;
  updatedAt: Date;
}

export interface InvoiceSettingsRepository {
  find(storeId: string): Promise<StoredInvoiceSettings | null>;
  /** Creates the store's row the first time, replaces the whole document after that. */
  save(
    storeId: string,
    settings: InvoiceSettings,
  ): Promise<StoredInvoiceSettings>;
}
