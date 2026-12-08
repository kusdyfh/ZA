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
import type { InvoiceSettingsResult } from './get-invoice-settings.use-case';

/** Replaces the store's whole invoice design (the admin always sends every field). */
@Injectable()
export class UpdateInvoiceSettingsUseCase {
  constructor(
    @Inject(INVOICE_SETTINGS_REPOSITORY)
    private readonly repository: InvoiceSettingsRepository,
    private readonly storeContext: StoreContext,
  ) {}

  async execute(input: InvoiceSettings): Promise<InvoiceSettingsResult> {
    const storeId = await this.storeContext.getCurrentStoreId();
    const saved = await this.repository.save(
      storeId,
      normalizeInvoiceSettings(input),
    );
    return {
      settings: normalizeInvoiceSettings(saved.settings),
      updatedAt: saved.updatedAt,
    };
  }
}
