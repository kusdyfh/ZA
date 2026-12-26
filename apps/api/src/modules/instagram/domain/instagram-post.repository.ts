import type { InstagramFraming } from '@za/shared';
import type { InstagramPicture, InstagramPost } from './instagram-post';

export const INSTAGRAM_POST_REPOSITORY = Symbol('INSTAGRAM_POST_REPOSITORY');

export interface InstagramPostRepository {
  /** The newest first. */
  list(storeId: string): Promise<InstagramPost[]>;
  /**
   * Puts a post first, in place of any with the same link, and deletes the
   * oldest beyond `keep`.
   */
  add(
    storeId: string,
    post: {
      permalink: string;
      picture: InstagramPicture;
      framing: InstagramFraming | null;
    },
    keep: number,
  ): Promise<void>;
  /** False when the store has no such post. */
  setFraming(
    storeId: string,
    postId: string,
    framing: InstagramFraming,
  ): Promise<boolean>;
  /** False when the store has no such post. */
  remove(storeId: string, postId: string): Promise<boolean>;
  findPicture(
    storeId: string,
    postId: string,
  ): Promise<InstagramPicture | null>;
}
