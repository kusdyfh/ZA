import { Module } from '@nestjs/common';
import { InstagramPostsService } from './application/instagram-posts.service';
import { INSTAGRAM_POST_REPOSITORY } from './domain/instagram-post.repository';
import { InstagramController } from './http/instagram.controller';
import { StorefrontInstagramController } from './http/storefront-instagram.controller';
import { PrismaInstagramPostRepository } from './infrastructure/prisma-instagram-post.repository';

/**
 * The homepage's Instagram section: posts staff add on the admin's
 * Instagram page, each a picture and a link. Nothing here talks to
 * Instagram. Pictures live in the database, like the posts.
 */
@Module({
  controllers: [InstagramController, StorefrontInstagramController],
  providers: [
    InstagramPostsService,
    {
      provide: INSTAGRAM_POST_REPOSITORY,
      useClass: PrismaInstagramPostRepository,
    },
  ],
})
export class InstagramModule {}
