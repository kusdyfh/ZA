import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { API_BASE_URL, apiFetch } from '@/lib/api/client';

export interface InstagramPost {
  id: string;
  permalink: string;
  isVideo: boolean;
  addedAt: string;
  /** Relative to the API base URL. */
  imagePath: string;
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
    mutationFn: ({ link, picture }: { link: string; picture: File }) => {
      const body = new FormData();
      body.append('link', link);
      body.append('file', picture);
      return apiFetch<InstagramPosts>('/cms/instagram/posts', {
        method: 'POST',
        body,
      });
    },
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
