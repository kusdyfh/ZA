import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { InstagramFraming } from '@za/shared';
import { API_BASE_URL, apiFetch } from '@/lib/api/client';

export interface InstagramPost {
  id: string;
  permalink: string;
  isVideo: boolean;
  addedAt: string;
  /** Relative to the API base URL. */
  imagePath: string;
  /** How the picture sits in its square; null fills the square from its middle. */
  framing: InstagramFraming | null;
}

/** What the homepage shows, newest first. */
export interface InstagramPosts {
  posts: InstagramPost[];
}

const KEY = ['instagram-posts'];

export function instagramImageUrl(post: InstagramPost): string {
  return `${API_BASE_URL}${post.imagePath}`;
}

export function useInstagramPostsQuery() {
  return useQuery({
    queryKey: KEY,
    queryFn: () => apiFetch<InstagramPosts>('/cms/instagram'),
  });
}

/** Shows a post first; with four already there, the oldest goes. */
export function useAddInstagramPostMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      link,
      picture,
      framing,
    }: {
      link: string;
      picture: File;
      framing: InstagramFraming | null;
    }) => {
      const body = new FormData();
      body.append('link', link);
      body.append('file', picture);
      if (framing) {
        body.append('framing[zoom]', String(framing.zoom));
        body.append('framing[offsetX]', String(framing.offsetX));
        body.append('framing[offsetY]', String(framing.offsetY));
      }
      return apiFetch<InstagramPosts>('/cms/instagram/posts', {
        method: 'POST',
        body,
      });
    },
    onSuccess: (posts) => queryClient.setQueryData(KEY, posts),
  });
}

/** Moves and zooms the picture of a post already on the homepage. */
export function useFrameInstagramPostMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, framing }: { id: string; framing: InstagramFraming }) =>
      apiFetch<InstagramPosts>(
        `/cms/instagram/posts/${encodeURIComponent(id)}`,
        { method: 'PATCH', body: { framing } },
      ),
    onSuccess: (posts) => queryClient.setQueryData(KEY, posts),
  });
}

export function useRemoveInstagramPostMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<InstagramPosts>(
        `/cms/instagram/posts/${encodeURIComponent(id)}`,
        { method: 'DELETE' },
      ),
    onSuccess: (posts) => queryClient.setQueryData(KEY, posts),
  });
}
