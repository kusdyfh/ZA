import { Inject, Injectable } from '@nestjs/common';
import { StoreContext } from '../../../../infrastructure/store/store-context.service';
import {
  normalizeInvoiceSettings,
  type InvoiceSettings,
} from '../../domain/invoice-settings';
import {
  INVOICE_SETTINGS_REPOSITORY,
  type InvoiceSettingsRepository,
} from '../../domain/repositories/invoice-settings.repository';

export interface InvoiceSettingsResult {
  settings: InvoiceSettings;
  /** Null until someone first saves the design (the defaults are in use). */
  updatedAt: Date | null;
}

/** The store's invoice design, with defaults for anything never saved. */
@Injectable()
export class GetInvoiceSettingsUseCase {
  constructor(
    @Inject(INVOICE_SETTINGS_REPOSITORY)
    private readonly repository: InvoiceSettingsRepository,
    private readonly storeContext: StoreContext,
  ) {}

  async execute(): Promise<InvoiceSettingsResult> {
    const storeId = await this.storeContext.getCurrentStoreId();
    const stored = await this.repository.find(storeId);
    return {
      settings: normalizeInvoiceSettings(stored?.settings),
      updatedAt: stored?.updatedAt ?? null,
    };
  }
}
