import {
  normalizeContactEmail,
  SOCIAL_PLATFORM_DETAILS,
  SOCIAL_PLATFORMS,
  STORE_CONTACT_LIMITS,
  type SocialPlatform,
} from './store-contact';

/**
 * The store's invitation to people with an audience: they leave an email and
 * their account, and staff contact them about advertising (admin →
 * Collaborations). The store's form and the API read what was typed the same
 * way, with `readCollaborationRequest`.
 */

/** The ranges of followers to choose from, each named by its smallest number. */
export const FOLLOWER_RANGES = [
  0, 10_000, 50_000, 100_000, 500_000, 1_000_000,
] as const;
export type FollowerRange = (typeof FOLLOWER_RANGES)[number];

/** Each range as people say it. */
export const FOLLOWER_RANGE_LABELS: Readonly<
  Record<'en' | 'ar', Readonly<Record<FollowerRange, string>>>
> = {
  en: {
    0: 'Under 10K',
    10_000: '10K – 50K',
    50_000: '50K – 100K',
    100_000: '100K – 500K',
    500_000: '500K – 1M',
    1_000_000: 'Over 1M',
  },
  ar: {
    0: 'أقل من 10 آلاف',
    10_000: '10 – 50 ألف',
    50_000: '50 – 100 ألف',
    100_000: '100 – 500 ألف',
    500_000: '500 ألف – مليون',
    1_000_000: 'أكثر من مليون',
  },
};

/** How far staff got with a request. */
export const COLLABORATION_STATUSES = [
  'NEW',
  'CONTACTED',
  'AGREED',
  'DECLINED',
] as const;
export type CollaborationStatus = (typeof COLLABORATION_STATUSES)[number];

/** The longest note staff can keep on a request. */
export const COLLABORATION_NOTE_LIMIT = 1000;

/** Someone's account on a social network. */
export interface SocialAccount {
  platform: SocialPlatform;
  /** Lowercase, without the @. */
  username: string;
}

export interface CollaborationRequest extends SocialAccount {
  email: string;
  followers: FollowerRange;
}

/** The parts of a request that can need correcting. */
export type CollaborationField = 'email' | 'account' | 'followers';

/** Text copied from a phone can carry invisible marks that only set its direction. */
const DIRECTION_MARKS = /[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g;

const typed = (raw: unknown): string =>
  typeof raw === 'string' ? raw.replace(DIRECTION_MARKS, '').trim() : '';

/** One plain address, so it can go into a mailto: link and add nothing to it. */
const EMAIL = /^[a-z\d.!#$%&'*+/=?^_`{|}~-]+@[a-z\d-]+(?:\.[a-z\d-]+)+$/;

const LATIN_USERNAME = /^(?=.*[a-z\d])[a-z\d._-]{1,64}$/;
/** YouTube handles can be in any alphabet. */
const ANY_USERNAME = /^(?=.*[\p{L}\p{N}])[\p{L}\p{M}\p{N}._-]{1,64}$/u;

/**
 * Where a link to someone's page carries their username. A network's other
 * pages (a post, a share, a search) don't match.
 */
const PROFILE_PATHS: Readonly<Record<SocialPlatform, RegExp>> = {
  instagram:
    /^\/(?!(?:p|reels?|tv|stories|explore|accounts|direct|share|s)(?:\/|$))([^/]+)/i,
  tiktok: /^\/@([^/]+)/,
  facebook:
    /^\/(?!(?:p|people|pages|groups|events|share|sharer|watch|reels?|videos?|photos?|stories|hashtag|marketplace|[^/]+\.php)(?:\/|$))([^/]+)/i,
  snapchat: /^\/(?:add\/|@)([^/]+)/i,
  x: /^\/(?!(?:i|home|explore|search|hashtag|intent|share|messages|notifications|settings)(?:\/|$))([^/]+)/i,
  youtube: /^\/@([^/]+)/,
  telegram: /^\/(?!(?:s|c|iv|share|joinchat|addstickers)(?:\/|$))([^/]+)/i,
  threads: /^\/@([^/]+)/,
};

function readUrl(written: string): URL | null {
  try {
    return new URL(
      /^https?:\/\//i.test(written) ? written : `https://${written}`,
    );
  } catch {
    return null;
  }
}

/** The network whose own site a link is on. Short links and redirects lead somewhere it can't tell, so they are none. */
function platformOf(url: URL): SocialPlatform | undefined {
  const host = url.hostname
    .toLowerCase()
    .replace(/^(?:www|m|mobile|web|[a-z]{2}-[a-z]{2})\./, '');
  return SOCIAL_PLATFORMS.find((platform) =>
    SOCIAL_PLATFORM_DETAILS[platform].hosts.includes(host),
  );
}

function usernameIn(platform: SocialPlatform, url: URL): string {
  // A Facebook profile without a name of its own goes by its number.
  if (platform === 'facebook' && url.pathname === '/profile.php') {
    return url.searchParams.get('id') ?? '';
  }
  const username = PROFILE_PATHS[platform].exec(url.pathname)?.[1] ?? '';
  try {
    return decodeURIComponent(username);
  } catch {
    return '';
  }
}

/**
 * The account someone means by a username (with or without @) on `platform`,
 * or by a link to their page, which says its own network. `null` when it is
 * neither.
 */
export function readSocialAccount(
  platform: SocialPlatform,
  raw: unknown,
): SocialAccount | null {
  const written = typed(raw);
  if (written.length > STORE_CONTACT_LIMITS.url) return null;

  const url = readUrl(written);
  const linked = url ? platformOf(url) : undefined;
  const account: SocialAccount =
    url && linked
      ? { platform: linked, username: usernameIn(linked, url).toLowerCase() }
      : { platform, username: written.replace(/^@/, '').toLowerCase() };
  const allowed =
    account.platform === 'youtube' ? ANY_USERNAME : LATIN_USERNAME;
  return allowed.test(account.username) ? account : null;
}

/** The account's page, built from its username: never a link someone typed. */
export function socialAccountUrl({
  platform,
  username,
}: SocialAccount): string {
  return SOCIAL_PLATFORM_DETAILS[platform].profileUrl(username);
}

/** What was typed as a request, or what in it needs correcting. */
export function readCollaborationRequest(raw: {
  email: unknown;
  platform: SocialPlatform;
  /** A username or a link. */
  account: unknown;
  followers: unknown;
}): { request: CollaborationRequest | null; invalid: CollaborationField[] } {
  const email = normalizeContactEmail(typed(raw.email)) ?? '';
  const account = readSocialAccount(raw.platform, raw.account);
  const followers = FOLLOWER_RANGES.find((range) => range === raw.followers);

  const invalid: CollaborationField[] = [];
  if (!EMAIL.test(email)) invalid.push('email');
  if (!account) invalid.push('account');
  if (followers === undefined) invalid.push('followers');

  return {
    request:
      account && followers !== undefined && invalid.length === 0
        ? { email, ...account, followers }
        : null,
    invalid,
  };
}
