import type { StoreContext } from '../../../../infrastructure/store/store-context.service';
import {
  DEFAULT_INVOICE_SETTINGS,
  type InvoiceSettings,
} from '../../domain/invoice-settings';
import type { InvoiceSettingsRepository } from '../../domain/repositories/invoice-settings.repository';
import { GetInvoiceSettingsUseCase } from './get-invoice-settings.use-case';
import { UpdateInvoiceSettingsUseCase } from './update-invoice-settings.use-case';

describe('invoice settings use cases', () => {
  let repository: jest.Mocked<InvoiceSettingsRepository>;
  let storeContext: StoreContext;

  beforeEach(() => {
    repository = { find: jest.fn(), save: jest.fn() };
    storeContext = {
      getCurrentStoreId: jest.fn().mockResolvedValue('store-1'),
    } as unknown as StoreContext;
  });

  it('returns the defaults, with no save date, before the design is ever saved', async () => {
    repository.find.mockResolvedValue(null);

    const result = await new GetInvoiceSettingsUseCase(
      repository,
      storeContext,
    ).execute();

    expect(repository.find).toHaveBeenCalledWith('store-1');
    expect(result).toEqual({
      settings: DEFAULT_INVOICE_SETTINGS,
      updatedAt: null,
    });
  });

  it("reads the current store's saved design", async () => {
    const savedAt = new Date('2026-12-08T10:00:00Z');
    repository.find.mockResolvedValue({
      settings: { storeName: 'ZA', paperSize: 'RECEIPT_80MM' },
      updatedAt: savedAt,
    });

    const result = await new GetInvoiceSettingsUseCase(
      repository,
      storeContext,
    ).execute();

    expect(result.settings).toMatchObject({
      storeName: 'ZA',
      paperSize: 'RECEIPT_80MM',
      language: 'ar',
    });
    expect(result.updatedAt).toBe(savedAt);
  });

  it('saves the whole design, trimmed, for the current store', async () => {
    const input: InvoiceSettings = {
      ...DEFAULT_INVOICE_SETTINGS,
      storeName: ' ZA Store ',
      phone: '0770 000 0000 ',
    };
    repository.save.mockImplementation((_storeId, settings) =>
      Promise.resolve({
        settings,
        updatedAt: new Date('2026-12-08T11:00:00Z'),
      }),
    );

    const result = await new UpdateInvoiceSettingsUseCase(
      repository,
      storeContext,
    ).execute(input);

    expect(repository.save).toHaveBeenCalledWith(
      'store-1',
      expect.objectContaining({
        storeName: 'ZA Store',
        phone: '0770 000 0000',
      }),
    );
    expect(result.settings.storeName).toBe('ZA Store');
    expect(result.updatedAt).toEqual(new Date('2026-12-08T11:00:00Z'));
  });
});
