/**
 * The printed invoice's design, as the API stores it (apps/api
 * src/modules/invoices/domain/invoice-settings.ts — keep the two in step).
 */
export const INVOICE_LANGUAGES = ['ar', 'en'] as const;
export type InvoiceLanguage = (typeof INVOICE_LANGUAGES)[number];

export const INVOICE_PAPER_SIZES = ['A4', 'A5', 'RECEIPT_80MM'] as const;
export type InvoicePaperSize = (typeof INVOICE_PAPER_SIZES)[number];

export const INVOICE_FONT_SCALES = ['SMALL', 'MEDIUM', 'LARGE'] as const;
export type InvoiceFontScale = (typeof INVOICE_FONT_SCALES)[number];

export interface InvoiceSettings {
  storeName: string;
  logoUrl: string;
  phone: string;
  address: string;
  email: string;
  website: string;
  extraInfo: string;
  language: InvoiceLanguage;
  paperSize: InvoicePaperSize;
  fontScale: InvoiceFontScale;
  accentColor: string;
  title: string;
  headerNote: string;
  footerNote: string;
  policyText: string;
  storeCopyEnabled: boolean;
  storeCopyLabel: string;
  storeCopyNote: string;
  customerCopyEnabled: boolean;
  customerCopyLabel: string;
  customerCopyNote: string;
  showSku: boolean;
  showCustomerEmail: boolean;
  showPaymentStatus: boolean;
  showOrderNotes: boolean;
  showCollectBox: boolean;
  showSignatures: boolean;
}

export interface InvoiceSettingsResponse extends InvoiceSettings {
  /** Null while the defaults are in use. */
  updatedAt: string | null;
}

export type InvoiceCopyKind = 'store' | 'customer';

/** The default thank-you line, per invoice language (the stored default is the Arabic one). */
export const DEFAULT_FOOTER_NOTE: Record<InvoiceLanguage, string> = {
  ar: 'شكرًا لتسوقكم معنا',
  en: 'Thank you for shopping with us',
};

/** Longest text the API accepts, per kind of field. */
export const INVOICE_TEXT_LIMITS = {
  short: 120,
  url: 500,
  long: 1000,
} as const;

export const HEX_COLOR_PATTERN = /^#[0-9A-Fa-f]{6}$/;
/** Empty, an http(s) address, or a path on this site — never `javascript:` or `data:`. */
export const LOGO_URL_PATTERN = /^(|https?:\/\/\S+|\/\S*)$/;

export const DEFAULT_INVOICE_SETTINGS: Readonly<InvoiceSettings> =
  Object.freeze({
    storeName: 'ZA Store',
    logoUrl: '',
    phone: '+964 776 279 0234',
    address: '',
    email: '',
    website: '',
    extraInfo: '',
    language: 'ar',
    paperSize: 'A4',
    fontScale: 'MEDIUM',
    accentColor: '#E8567F',
    title: '',
    headerNote: '',
    footerNote: DEFAULT_FOOTER_NOTE.ar,
    policyText: '',
    storeCopyEnabled: true,
    storeCopyLabel: '',
    storeCopyNote: '',
    customerCopyEnabled: true,
    customerCopyLabel: '',
    customerCopyNote: '',
    showSku: true,
    showCustomerEmail: true,
    showPaymentStatus: true,
    showOrderNotes: true,
    showCollectBox: true,
    showSignatures: true,
  });

/** The settings part of an API response (drops `updatedAt`). */
export function settingsOf(response: InvoiceSettingsResponse): InvoiceSettings {
  const { updatedAt: _updatedAt, ...settings } = response;
  return settings;
}
