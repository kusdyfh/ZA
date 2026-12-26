import type { InstagramFraming } from '@za/shared';

/** How many posts the homepage shows, newest first. */
export const INSTAGRAM_POSTS_SHOWN = 4;

/** The same cap as a product photo's. */
export const INSTAGRAM_PICTURE_MAX_BYTES = 10 * 1024 * 1024;

export interface InstagramPicture {
  bytes: Buffer;
  /** image/jpeg, image/png, image/webp or image/gif, read from the bytes themselves. */
  type: string;
}

/** A post as stored, without its picture's bytes. */
export interface InstagramPost {
  id: string;
  permalink: string;
  /** How its picture sits in its square. Null until staff move or zoom it: it then fills the square. */
  framing: InstagramFraming | null;
  createdAt: Date;
}

/** /p/…, /reel/… or /tv/…, with the account's name before it or not. */
const POST_PATH = /^\/(?:([\w.]+)\/)?(p|reel|reels|tv)\/([\w-]+)\/?$/;

/**
 * A pasted link to a post, reduced to the post itself (Instagram's "Copy
 * link" adds tracking parameters), or null when it isn't one: another site,
 * or an account's page. The short /share/… links keep their own path, as
 * their code isn't the post's.
 */
export function instagramPermalinkOf(pasted: string): string | null {
  const text = pasted.trim();
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
  } catch {
    return null;
  }
  if (!/^(?:www\.|m\.)?instagram\.com$/.test(url.hostname) || url.port) {
    return null;
  }
  const match = POST_PATH.exec(url.pathname);
  if (!match) {
    return null;
  }
  const [, before, kind, code] = match;
  const path = `${kind === 'reels' ? 'reel' : kind}/${code}/`;
  return `https://www.instagram.com/${before === 'share' ? 'share/' : ''}${path}`;
}

/** A reel or a video, marked as one on its picture. */
export function isInstagramVideo(permalink: string): boolean {
  return /\/(?:reel|tv)\//.test(permalink);
}

/** Where a post's picture is served, relative to the API's base URL (…/v1). */
export function instagramImagePath(postId: string): string {
  return `/storefront/instagram/media/${encodeURIComponent(postId)}`;
}
