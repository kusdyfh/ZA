import { Inject, Injectable } from '@nestjs/common';
import type { InstagramFraming } from '@za/shared';
import { StoreContext } from '../../../infrastructure/store/store-context.service';
import { detectImageType } from '../../../shared/media/image-signature';
import {
  INSTAGRAM_POSTS_SHOWN,
  instagramPermalinkOf,
  type InstagramPicture,
  type InstagramPost,
} from '../domain/instagram-post';
import {
  INSTAGRAM_POST_REPOSITORY,
  type InstagramPostRepository,
} from '../domain/instagram-post.repository';
import {
  InstagramPostNotFoundError,
  InvalidInstagramLinkError,
  InvalidInstagramPictureError,
} from '../domain/instagram.errors';

/** The posts staff picked for the homepage's Instagram section. */
@Injectable()
export class InstagramPostsService {
  constructor(
    @Inject(INSTAGRAM_POST_REPOSITORY)
    private readonly repository: InstagramPostRepository,
    private readonly storeContext: StoreContext,
  ) {}

  async list(): Promise<InstagramPost[]> {
    return this.repository.list(await this.storeContext.getCurrentStoreId());
  }

  /** Shows a post first; the homepage has room for four, so the oldest goes. */
  async add(
    link: string,
    picture: Buffer | undefined,
    framing: InstagramFraming | null,
  ): Promise<InstagramPost[]> {
    const permalink = instagramPermalinkOf(link);
    if (!permalink) {
      throw new InvalidInstagramLinkError();
    }
    // The type comes from the file's own bytes, never from what the browser
    // claimed: nothing but a picture can end up served to visitors.
    const type = picture ? detectImageType(picture)?.mimeType : undefined;
    if (!picture || !type) {
      throw new InvalidInstagramPictureError();
    }
    const storeId = await this.storeContext.getCurrentStoreId();
    await this.repository.add(
      storeId,
      { permalink, picture: { bytes: picture, type }, framing },
      INSTAGRAM_POSTS_SHOWN,
    );
    return this.repository.list(storeId);
  }

  /** Moves and zooms a post's picture in its square. */
  async frame(
    postId: string,
    framing: InstagramFraming,
  ): Promise<InstagramPost[]> {
    const storeId = await this.storeContext.getCurrentStoreId();
    if (!(await this.repository.setFraming(storeId, postId, framing))) {
      throw new InstagramPostNotFoundError();
    }
    return this.repository.list(storeId);
  }

  async remove(postId: string): Promise<InstagramPost[]> {
    const storeId = await this.storeContext.getCurrentStoreId();
    if (!(await this.repository.remove(storeId, postId))) {
      throw new InstagramPostNotFoundError();
    }
    return this.repository.list(storeId);
  }

  async picture(postId: string): Promise<InstagramPicture> {
    const storeId = await this.storeContext.getCurrentStoreId();
    const picture = await this.repository.findPicture(storeId, postId);
    if (!picture) {
      throw new InstagramPostNotFoundError();
    }
    return picture;
  }
}
