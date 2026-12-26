import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength } from 'class-validator';
import {
  instagramImagePath,
  isInstagramVideo,
  type InstagramPost,
} from '../domain/instagram-post';

/** Sent as a form, with the picture in `file`. */
export class AddInstagramPostDto {
  @ApiProperty({
    description: 'A link to the post, as Instagram’s "Copy link" gives it.',
    example: 'https://www.instagram.com/p/ABC123/',
  })
  @IsString()
  @MaxLength(500)
  link!: string;
}

export class InstagramPostDto {
  @ApiProperty()
  id!: string;

  @ApiProperty({ description: 'The post on Instagram.' })
  permalink!: string;

  @ApiProperty({ description: 'A reel or a video.' })
  isVideo!: boolean;

  @ApiProperty({ description: 'When it was added to the homepage.' })
  addedAt!: string;

  @ApiProperty({
    description:
      'Where its picture is served, relative to the API base URL (…/v1).',
    example: '/storefront/instagram/media/clx0example',
  })
  imagePath!: string;
}

export class InstagramPostsResponseDto {
  @ApiProperty({ type: [InstagramPostDto], description: 'Newest first.' })
  posts!: InstagramPostDto[];

  static fromPosts(posts: InstagramPost[]): InstagramPostsResponseDto {
    return Object.assign(new InstagramPostsResponseDto(), {
      posts: posts.map((post) =>
        Object.assign(new InstagramPostDto(), {
          id: post.id,
          permalink: post.permalink,
          isVideo: isInstagramVideo(post.permalink),
          addedAt: post.createdAt.toISOString(),
          imagePath: instagramImagePath(post.id),
        }),
      ),
    });
  }
}
