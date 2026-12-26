import { Injectable } from '@nestjs/common';
import type { InstagramFraming } from '@za/shared';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';
import type { InstagramPicture, InstagramPost } from '../domain/instagram-post';
import type { InstagramPostRepository } from '../domain/instagram-post.repository';

@Injectable()
export class PrismaInstagramPostRepository implements InstagramPostRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** Without the pictures' bytes, which only the picture route reads. */
  async list(storeId: string): Promise<InstagramPost[]> {
    const records = await this.prisma.instagramPost.findMany({
      where: { storeId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        permalink: true,
        zoom: true,
        offsetX: true,
        offsetY: true,
        createdAt: true,
      },
    });
    return records.map(({ zoom, offsetX, offsetY, ...post }) => ({
      ...post,
      framing:
        zoom === null || offsetX === null || offsetY === null
          ? null
          : { zoom, offsetX, offsetY },
    }));
  }

  async add(
    storeId: string,
    post: {
      permalink: string;
      picture: InstagramPicture;
      framing: InstagramFraming | null;
    },
    keep: number,
  ): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      // A new row rather than an update: browsers keep a post's picture for
      // a year, so a new picture needs a new id.
      await tx.instagramPost.deleteMany({
        where: { storeId, permalink: post.permalink },
      });
      await tx.instagramPost.create({
        data: {
          storeId,
          permalink: post.permalink,
          image: post.picture.bytes,
          imageType: post.picture.type,
          zoom: post.framing?.zoom,
          offsetX: post.framing?.offsetX,
          offsetY: post.framing?.offsetY,
        },
        select: { id: true },
      });
      const beyond = await tx.instagramPost.findMany({
        where: { storeId },
        orderBy: { createdAt: 'desc' },
        skip: keep,
        select: { id: true },
      });
      if (beyond.length > 0) {
        await tx.instagramPost.deleteMany({
          where: { id: { in: beyond.map(({ id }) => id) } },
        });
      }
    });
  }

  async setFraming(
    storeId: string,
    postId: string,
    { zoom, offsetX, offsetY }: InstagramFraming,
  ): Promise<boolean> {
    const { count } = await this.prisma.instagramPost.updateMany({
      where: { id: postId, storeId },
      data: { zoom, offsetX, offsetY },
    });
    return count > 0;
  }

  async remove(storeId: string, postId: string): Promise<boolean> {
    const { count } = await this.prisma.instagramPost.deleteMany({
      where: { id: postId, storeId },
    });
    return count > 0;
  }

  async findPicture(
    storeId: string,
    postId: string,
  ): Promise<InstagramPicture | null> {
    const record = await this.prisma.instagramPost.findFirst({
      where: { id: postId, storeId },
      select: { image: true, imageType: true },
    });
    return record ? { bytes: record.image, type: record.imageType } : null;
  }
}
