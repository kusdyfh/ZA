/**
 * How the printed order invoice looks and what it says. Staff edit this
 * from the admin's Invoice design page; every order's invoice is printed
 * with it. Stored as one JSON document per store (see the Prisma model's
 * doc comment), so it is always read through `normalizeInvoiceSettings`:
 * a key missing from an older row, or a value of the wrong kind, falls
 * back to the default instead of breaking the print.
 */
export const INVOICE_LANGUAGES = ['ar', 'en'] as const;
export type InvoiceLanguage = (typeof INVOICE_LANGUAGES)[number];

/** A4 and A5 sheets, or an 80 mm thermal receipt roll. */
export const INVOICE_PAPER_SIZES = ['A4', 'A5', 'RECEIPT_80MM'] as const;
export type InvoicePaperSize = (typeof INVOICE_PAPER_SIZES)[number];

export const INVOICE_FONT_SCALES = ['SMALL', 'MEDIUM', 'LARGE'] as const;
export type InvoiceFontScale = (typeof INVOICE_FONT_SCALES)[number];

export interface InvoiceSettings {
  // The store, as printed in the invoice header.
  storeName: string;
  /** An uploaded image's address; empty for no logo. */
  logoUrl: string;
  phone: string;
  address: string;
  email: string;
  website: string;
  /** One free line under the contact details (a registration number, an Instagram handle…). */
  extraInfo: string;

  // Look.
  language: InvoiceLanguage;
  paperSize: InvoicePaperSize;
  fontScale: InvoiceFontScale;
  /** `#RRGGBB`, used for the header rule, headings and the totals box. */
  accentColor: string;

  // Wording. An empty title or copy label prints the default for the invoice's language.
  title: string;
  headerNote: string;
  footerNote: string;
  /** Returns/exchange policy, printed on the customer's copy. */
  policyText: string;

  // The two copies: one kept by the store, one that goes out with the parcel.
  storeCopyEnabled: boolean;
  storeCopyLabel: string;
  storeCopyNote: string;
  customerCopyEnabled: boolean;
  customerCopyLabel: string;
  customerCopyNote: string;

  // What appears on the invoice.
  showSku: boolean;
  showCustomerEmail: boolean;
  showPaymentStatus: boolean;
  /** Notes on the order that are not marked internal. */
  showOrderNotes: boolean;
  /** A bold "amount to collect" box when cash on delivery is still unpaid. */
  showCollectBox: boolean;
  /** Prepared-by / received-by signature lines. */
  showSignatures: boolean;
}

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
    footerNote: 'شكرًا لتسوقكم معنا',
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

const ENUM_VALUES: Partial<Record<keyof InvoiceSettings, readonly string[]>> = {
  language: INVOICE_LANGUAGES,
  paperSize: INVOICE_PAPER_SIZES,
  fontScale: INVOICE_FONT_SCALES,
};

function isValid(key: keyof InvoiceSettings, value: unknown): boolean {
  const fallback = DEFAULT_INVOICE_SETTINGS[key];
  if (typeof value !== typeof fallback) return false;
  const allowed = ENUM_VALUES[key];
  if (allowed) return allowed.includes(value as string);
  if (key === 'accentColor') return HEX_COLOR_PATTERN.test(value as string);
  if (key === 'logoUrl') return LOGO_URL_PATTERN.test(value as string);
  return true;
}

/** A stored (or incoming) document as a complete, valid settings object; unknown keys are dropped. */
export function normalizeInvoiceSettings(raw: unknown): InvoiceSettings {
  const source =
    raw && typeof raw === 'object' && !Array.isArray(raw)
      ? (raw as Record<string, unknown>)
      : {};
  const result = { ...DEFAULT_INVOICE_SETTINGS } as Record<
    keyof InvoiceSettings,
    unknown
  >;
  for (const key of Object.keys(DEFAULT_INVOICE_SETTINGS) as Array<
    keyof InvoiceSettings
  >) {
    const value = source[key];
    if (isValid(key, value)) {
      result[key] = typeof value === 'string' ? value.trim() : value;
    }
  }
  return result as unknown as InvoiceSettings;
}
