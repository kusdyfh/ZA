import { ApiProperty } from '@nestjs/swagger';
import {
  INSTAGRAM_OFFSET_LIMIT,
  INSTAGRAM_ZOOM_MAX,
  INSTAGRAM_ZOOM_MIN,
  type InstagramFraming,
} from '@za/shared';
import { Type } from 'class-transformer';
import {
  IsDefined,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import {
  instagramImagePath,
  isInstagramVideo,
  type InstagramPost,
} from '../domain/instagram-post';

/** How a picture sits in its square — see `InstagramFraming` in @za/shared. */
export class InstagramFramingDto implements InstagramFraming {
  @ApiProperty({
    description: 'The picture’s width: 1 is as wide as the square.',
    example: 1.2,
  })
  @IsNumber({ allowNaN: false, allowInfinity: false })
  @Min(INSTAGRAM_ZOOM_MIN)
  @Max(INSTAGRAM_ZOOM_MAX)
  zoom!: number;

  @ApiProperty({
    description:
      'How far the picture’s middle is right (+) or left (−) of the square’s, in % of the square.',
    example: 0,
  })
  @IsNumber({ allowNaN: false, allowInfinity: false })
  @Min(-INSTAGRAM_OFFSET_LIMIT)
  @Max(INSTAGRAM_OFFSET_LIMIT)
  offsetX!: number;

  @ApiProperty({
    description:
      'How far the picture’s middle is below (+) or above (−) the square’s, in % of the square.',
    example: 12.5,
  })
  @IsNumber({ allowNaN: false, allowInfinity: false })
  @Min(-INSTAGRAM_OFFSET_LIMIT)
  @Max(INSTAGRAM_OFFSET_LIMIT)
  offsetY!: number;
}

/** Sent as a form, with the picture in `file`. */
export class AddInstagramPostDto {
  @ApiProperty({
    description: 'A link to the post, as Instagram’s "Copy link" gives it.',
    example: 'https://www.instagram.com/p/ABC123/',
  })
  @IsString()
  @MaxLength(500)
  link!: string;

  @ApiProperty({
    required: false,
    description:
      'How the picture sits in its square, as the fields `framing[zoom]`, `framing[offsetX]` and `framing[offsetY]`. Without it the picture fills the square from its middle.',
  })
  @ValidateNested()
  @Type(() => InstagramFramingDto)
  @IsOptional()
  framing?: InstagramFramingDto;
}

export class FrameInstagramPostDto {
  @ApiProperty()
  @IsDefined()
  @ValidateNested()
  @Type(() => InstagramFramingDto)
  framing!: InstagramFramingDto;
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

  @ApiProperty({
    type: InstagramFramingDto,
    nullable: true,
    description:
      'How the picture sits in its square. Null fills the square from the picture’s middle.',
  })
  framing!: InstagramFraming | null;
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
          framing: post.framing,
        }),
      ),
    });
  }
}
