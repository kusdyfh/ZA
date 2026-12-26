import { useQuery } from '@tanstack/react-query';
import { normalizeInstagramFraming, type InstagramFraming } from '@za/shared';
import { apiFetch, LIVE_DATA } from '@/lib/api/client';
import { API_BASE_URL } from '@/lib/config';

export interface InstagramPost {
  id: string;
  /** The post on instagram.com. */
  permalink: string;
  isVideo: boolean;
  /** The post's picture, as the API stores and serves it. */
  imageUrl: string;
  /** How staff moved and zoomed the picture in its square; null fills the square from its middle. */
  framing: InstagramFraming | null;
}

const PERMALINK = /^https:\/\/www\.instagram\.com\//;
const IMAGE_PATH = /^\/storefront\/instagram\/media\/[A-Za-z0-9]{1,64}$/;

function postOf(value: unknown): InstagramPost | null {
  if (typeof value !== 'object' || value === null) return null;
  const { id, permalink, isVideo, imagePath, framing } = value as Record<
    string,
    unknown
  >;
  if (
    typeof id !== 'string' ||
    typeof permalink !== 'string' ||
    !PERMALINK.test(permalink) ||
    typeof imagePath !== 'string' ||
    !IMAGE_PATH.test(imagePath)
  ) {
    return null;
  }
  return {
    id,
    permalink,
    isVideo: isVideo === true,
    imageUrl: `${API_BASE_URL}${imagePath}`,
    framing: normalizeInstagramFraming(framing),
  };
}

/** Keeps only posts that can be shown and links that stay on Instagram. */
export function normalizeInstagramPosts(value: unknown): InstagramPost[] {
  return Array.isArray(value)
    ? value.map(postOf).filter((post): post is InstagramPost => post !== null)
    : [];
}

/**
 * Read fresh on every server render (`LIVE_DATA`), like the homepage texts:
 * a post added in the admin shows on the next page load.
 */
export function instagramPostsQueryOptions() {
  return {
    queryKey: ['instagram-posts'] as const,
    queryFn: async (): Promise<InstagramPost[]> => {
      const result = await apiFetch<{ posts: unknown }>(
        '/storefront/instagram',
        { auth: false, ...LIVE_DATA },
      );
      return normalizeInstagramPosts(result.posts);
    },
  };
}

/** The posts staff added, newest first; none while loading or if they can't be read. */
export function useInstagramPosts(): InstagramPost[] {
  return useQuery(instagramPostsQueryOptions()).data ?? [];
}
