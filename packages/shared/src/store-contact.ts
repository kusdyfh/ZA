import { normalizeIraqiPhone } from './iraqi-phone';

/**
 * How customers reach the store: a support email, a phone number, a WhatsApp
 * number, a short address line and the store's social media accounts. Staff
 * set them on the admin's "Contact & social" page. The storefront shows each
 * one only when it is set: an empty field leaves no trace (no icon, no label,
 * no button).
 *
 * Until a store first saves them, it uses DEFAULT_STORE_CONTACT. After that
 * the API keeps exactly what was saved. Everything reads them through
 * `normalizeStoreContact`.
 */

/** The social networks a store can link to, in the order the admin offers them. */
export const SOCIAL_PLATFORMS = [
  'instagram',
  'tiktok',
  'facebook',
  'snapchat',
  'x',
  'youtube',
  'telegram',
  'threads',
] as const;
export type SocialPlatform = (typeof SOCIAL_PLATFORMS)[number];

interface SocialPlatformDetails {
  /** The network's own name, the same in every language. */
  name: string;
  /** The web addresses its profile links live on (subdomains included). */
  hosts: readonly string[];
  /** A profile's link from its username. */
  profileUrl: (username: string) => string;
}

export const SOCIAL_PLATFORM_DETAILS: Readonly<
  Record<SocialPlatform, SocialPlatformDetails>
> = Object.freeze({
  instagram: {
    name: 'Instagram',
    hosts: ['instagram.com'],
    profileUrl: (username) => `https://www.instagram.com/${username}`,
  },
  tiktok: {
    name: 'TikTok',
    hosts: ['tiktok.com'],
    profileUrl: (username) => `https://www.tiktok.com/@${username}`,
  },
  facebook: {
    name: 'Facebook',
    hosts: ['facebook.com', 'fb.com', 'fb.me'],
    profileUrl: (username) => `https://www.facebook.com/${username}`,
  },
  snapchat: {
    name: 'Snapchat',
    hosts: ['snapchat.com'],
    profileUrl: (username) => `https://www.snapchat.com/add/${username}`,
  },
  x: {
    name: 'X',
    hosts: ['x.com', 'twitter.com'],
    profileUrl: (username) => `https://x.com/${username}`,
  },
  youtube: {
    name: 'YouTube',
    hosts: ['youtube.com', 'youtu.be'],
    profileUrl: (username) => `https://www.youtube.com/@${username}`,
  },
  telegram: {
    name: 'Telegram',
    hosts: ['t.me', 'telegram.me'],
    profileUrl: (username) => `https://t.me/${username}`,
  },
  threads: {
    name: 'Threads',
    hosts: ['threads.net', 'threads.com'],
    profileUrl: (username) => `https://www.threads.net/@${username}`,
  },
});

export interface SocialLink {
  platform: SocialPlatform;
  /** The profile's full https link. */
  url: string;
}

export interface StoreContact {
  /** The support email, or empty. */
  email: string;
  /** The phone number in international form (+964…), or empty. */
  phone: string;
  /** The WhatsApp number in international form, or empty (no WhatsApp buttons). */
  whatsapp: string;
  /** Where the store is, in one short line ("Baghdad, Iraq"), or empty. */
  address: string;
  /** At most one link per network, in the order they are shown. */
  socials: SocialLink[];
}

export const STORE_CONTACT_LIMITS = Object.freeze({
  email: 254,
  address: 120,
  url: 300,
});

/** What the store showed before contacts could be edited: its Instagram account and city. */
export const DEFAULT_STORE_CONTACT: Readonly<StoreContact> =
  Object.freeze<StoreContact>({
    email: '',
    phone: '+9647762790234',
    whatsapp: '+9647762790234',
    address: 'Baghdad, Iraq',
    socials: [
      { platform: 'instagram', url: 'https://www.instagram.com/za_store0' },
    ],
  });

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const INTERNATIONAL_NUMBER = /^\+[1-9]\d{6,14}$/;
const USERNAME = /^[A-Za-z0-9._-]{1,64}$/;

const isText = (value: unknown): value is string => typeof value === 'string';

/** The email as stored (lowercase, trimmed); `''` when empty, `null` when it isn't an email. */
export function normalizeContactEmail(raw: unknown): string | null {
  const email = isText(raw) ? raw.trim().toLowerCase() : '';
  if (email === '') return '';
  return email.length <= STORE_CONTACT_LIMITS.email && EMAIL_PATTERN.test(email)
    ? email
    : null;
}

/**
 * A phone number in international form: `+964…` for an Iraqi number written
 * any usual way (0770…, 770…, 964770…), or any number written with its
 * country code (+44…, 0044…). `''` when empty, `null` when it isn't a number.
 */
export function normalizeContactPhone(raw: unknown): string | null {
  const written = isText(raw) ? raw.trim() : '';
  if (written === '') return '';
  const iraqiMobile = normalizeIraqiPhone(written);
  if (iraqiMobile) return iraqiMobile;
  const digits = written.replace(/[\s().-]/g, '');
  const international = digits.startsWith('00')
    ? `+${digits.slice(2)}`
    : digits;
  return INTERNATIONAL_NUMBER.test(international) ? international : null;
}

/** A phone number as people read it: an Iraqi mobile as +964 770 123 4567. */
export function formatContactPhone(phone: string): string {
  const iraqiMobile = /^\+964(7\d{2})(\d{3})(\d{4})$/.exec(phone);
  return iraqiMobile
    ? `+964 ${iraqiMobile[1]} ${iraqiMobile[2]} ${iraqiMobile[3]}`
    : phone;
}

/**
 * A WhatsApp chat with a number, the message already typed in (the sender
 * can still change it before sending). `null` when the number can't be read.
 */
export function whatsappChatUrl(
  phone: string,
  message?: string,
): string | null {
  const number = normalizeContactPhone(phone);
  if (!number) return null;
  const text = message ? `?text=${encodeURIComponent(message)}` : '';
  return `https://wa.me/${number.slice(1)}${text}`;
}

function belongsTo(platform: SocialPlatform, hostname: string): boolean {
  const host = hostname.toLowerCase();
  return SOCIAL_PLATFORM_DETAILS[platform].hosts.some(
    (domain) => host === domain || host.endsWith(`.${domain}`),
  );
}

/** Share links carry tracking tokens (`?igsh=…`, `?si=…`); a profile link doesn't need them. */
const TRACKING_PARAM =
  /^(utm_.*|igsh|igshid|si|fbclid|mibextid|_t|_r|is_from_webapp|sender_device|share_.*)$/i;

/**
 * `written` read as a link: the profile's link (https, without tracking),
 * `null` when it points at the network but not at a profile, `undefined`
 * when it isn't a link to this network at all.
 */
function readProfileLink(
  platform: SocialPlatform,
  written: string,
): string | null | undefined {
  let url: URL;
  try {
    url = new URL(
      /^[a-z][a-z\d+.-]*:/i.test(written) ? written : `https://${written}`,
    );
  } catch {
    return undefined;
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return undefined;
  if (!belongsTo(platform, url.hostname)) return undefined;
  if (url.username || url.password) return null;
  url.protocol = 'https:';
  url.hash = '';
  for (const name of [...url.searchParams.keys()]) {
    if (TRACKING_PARAM.test(name)) url.searchParams.delete(name);
  }
  if (url.pathname === '/' && url.search === '') return null;
  return url.toString().replace(/\/$/, '');
}

/**
 * A social profile's link as stored: always https, on the network's own
 * site. Takes a full link, a link without https://, or just the username
 * (with or without @). `''` when empty, `null` when it isn't a link to that
 * network.
 */
export function normalizeSocialUrl(
  platform: SocialPlatform,
  raw: unknown,
): string | null {
  const written = isText(raw) ? raw.trim() : '';
  if (written === '') return '';
  if (written.length > STORE_CONTACT_LIMITS.url) return null;

  const link = readProfileLink(platform, written);
  if (link !== undefined) return link;
  // Not a link to the network: maybe just the username (`za.store`, `@za_store0`).
  const username = written.replace(/^@/, '');
  return USERNAME.test(username)
    ? SOCIAL_PLATFORM_DETAILS[platform].profileUrl(username)
    : null;
}

/** The username a profile link shows, such as `@za_store0`, when there is one. */
export function socialUsernameOf(link: SocialLink): string | null {
  let url: URL;
  try {
    url = new URL(link.url);
  } catch {
    return null;
  }
  const segments = url.pathname.split('/').filter(Boolean);
  const candidate =
    link.platform === 'snapchat' && segments[0] === 'add'
      ? segments[1]
      : segments.length === 1
        ? segments[0]
        : undefined;
  if (!candidate) return null;
  const username = decodeURIComponent(candidate).replace(/^@/, '');
  return USERNAME.test(username) && !username.includes('.php')
    ? `@${username}`
    : null;
}

/** Something that stops the contacts from being saved. */
export type StoreContactProblem =
  | { field: 'email'; problem: 'invalidEmail' }
  | { field: 'phone' | 'whatsapp'; problem: 'invalidPhone' }
  | { field: 'address'; problem: 'tooLong'; limit: number }
  /** `field` is `socials.<index>`. */
  | { field: string; problem: 'unknownPlatform' | 'invalidLink' | 'duplicate' }
  | { field: 'socials'; problem: 'tooMany'; limit: number };

function entriesOf(raw: unknown): Record<string, unknown> {
  return raw && typeof raw === 'object' && !Array.isArray(raw)
    ? (raw as Record<string, unknown>)
    : {};
}

const isPlatform = (value: unknown): value is SocialPlatform =>
  (SOCIAL_PLATFORMS as readonly unknown[]).includes(value);

const cleanAddress = (value: unknown): string =>
  isText(value) ? value.replace(/\s+/g, ' ').trim() : '';

/** Everything wrong with contacts about to be saved, each naming its field. */
export function storeContactProblems(raw: unknown): StoreContactProblem[] {
  const source = entriesOf(raw);
  const problems: StoreContactProblem[] = [];
  if (normalizeContactEmail(source.email) === null) {
    problems.push({ field: 'email', problem: 'invalidEmail' });
  }
  for (const field of ['phone', 'whatsapp'] as const) {
    if (normalizeContactPhone(source[field]) === null) {
      problems.push({ field, problem: 'invalidPhone' });
    }
  }
  if (cleanAddress(source.address).length > STORE_CONTACT_LIMITS.address) {
    problems.push({
      field: 'address',
      problem: 'tooLong',
      limit: STORE_CONTACT_LIMITS.address,
    });
  }
  const socials = Array.isArray(source.socials) ? source.socials : [];
  if (socials.length > SOCIAL_PLATFORMS.length) {
    problems.push({
      field: 'socials',
      problem: 'tooMany',
      limit: SOCIAL_PLATFORMS.length,
    });
  }
  const seen = new Set<SocialPlatform>();
  socials.forEach((raw, index) => {
    const link = entriesOf(raw);
    const field = `socials.${index}`;
    if (!isPlatform(link.platform)) {
      problems.push({ field, problem: 'unknownPlatform' });
      return;
    }
    if (seen.has(link.platform)) {
      problems.push({ field, problem: 'duplicate' });
    }
    seen.add(link.platform);
    if (!normalizeSocialUrl(link.platform, link.url)) {
      problems.push({ field, problem: 'invalidLink' });
    }
  });
  return problems;
}

/**
 * Stored (or incoming) contacts as complete ones. Nothing saved yet means
 * the defaults; after that, a field that is missing takes its default and
 * anything that can't be read is left out.
 */
export function normalizeStoreContact(raw: unknown): StoreContact {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {
      ...DEFAULT_STORE_CONTACT,
      socials: DEFAULT_STORE_CONTACT.socials.map((link) => ({ ...link })),
    };
  }
  const source = raw as Record<string, unknown>;
  const pick = <T>(field: keyof StoreContact, read: () => T, fallback: T): T =>
    field in source ? read() : fallback;

  const socials: SocialLink[] = [];
  if (Array.isArray(source.socials)) {
    for (const item of source.socials) {
      const link = entriesOf(item);
      if (!isPlatform(link.platform)) continue;
      if (socials.some(({ platform }) => platform === link.platform)) continue;
      const url = normalizeSocialUrl(link.platform, link.url);
      if (url) socials.push({ platform: link.platform, url });
    }
  }

  return {
    email: pick(
      'email',
      () => normalizeContactEmail(source.email) ?? '',
      DEFAULT_STORE_CONTACT.email,
    ),
    phone: pick(
      'phone',
      () => normalizeContactPhone(source.phone) ?? '',
      DEFAULT_STORE_CONTACT.phone,
    ),
    whatsapp: pick(
      'whatsapp',
      () => normalizeContactPhone(source.whatsapp) ?? '',
      DEFAULT_STORE_CONTACT.whatsapp,
    ),
    address: pick(
      'address',
      () => cleanAddress(source.address).slice(0, STORE_CONTACT_LIMITS.address),
      DEFAULT_STORE_CONTACT.address,
    ),
    socials: pick(
      'socials',
      () => socials.slice(0, SOCIAL_PLATFORMS.length),
      DEFAULT_STORE_CONTACT.socials.map((link) => ({ ...link })),
    ),
  };
}
