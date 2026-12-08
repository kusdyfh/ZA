import {
  DEFAULT_INVOICE_SETTINGS,
  normalizeInvoiceSettings,
} from './invoice-settings';

describe('normalizeInvoiceSettings', () => {
  it('gives the defaults when nothing has been saved', () => {
    expect(normalizeInvoiceSettings(undefined)).toEqual(
      DEFAULT_INVOICE_SETTINGS,
    );
    expect(normalizeInvoiceSettings(null)).toEqual(DEFAULT_INVOICE_SETTINGS);
    expect(normalizeInvoiceSettings(['not', 'an', 'object'])).toEqual(
      DEFAULT_INVOICE_SETTINGS,
    );
  });

  it('keeps saved values and fills keys an older document never had', () => {
    const result = normalizeInvoiceSettings({
      storeName: '  متجر زا  ',
      paperSize: 'A5',
      showSku: false,
    });

    expect(result.storeName).toBe('متجر زا');
    expect(result.paperSize).toBe('A5');
    expect(result.showSku).toBe(false);
    expect(result.accentColor).toBe(DEFAULT_INVOICE_SETTINGS.accentColor);
    expect(result.customerCopyEnabled).toBe(true);
  });

  it('falls back to the default for a value of the wrong kind, and drops unknown keys', () => {
    const result = normalizeInvoiceSettings({
      paperSize: 'LETTER',
      language: 'fr',
      accentColor: 'pink',
      logoUrl: 'javascript:alert(1)',
      showSku: 'yes',
      somethingElse: 1,
    });

    expect(result.paperSize).toBe('A4');
    expect(result.language).toBe('ar');
    expect(result.accentColor).toBe('#E8567F');
    expect(result.logoUrl).toBe('');
    expect(result.showSku).toBe(true);
    expect(result).not.toHaveProperty('somethingElse');
  });

  it('accepts an uploaded logo address or a site path', () => {
    expect(
      normalizeInvoiceSettings({ logoUrl: 'https://cdn.example.com/logo.png' })
        .logoUrl,
    ).toBe('https://cdn.example.com/logo.png');
    expect(
      normalizeInvoiceSettings({ logoUrl: '/uploads/logo.png' }).logoUrl,
    ).toBe('/uploads/logo.png');
  });
});
