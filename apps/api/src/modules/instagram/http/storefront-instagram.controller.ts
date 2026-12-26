import { Controller, Get, Param, Res } from '@nestjs/common';
import { ApiOkResponse, ApiProduces, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { Public } from '../../../shared/decorators/public.decorator';
import { InstagramPostsResponseDto } from '../application/instagram.dto';
import { InstagramPostsService } from '../application/instagram-posts.service';

/** Public storefront reads: the homepage's Instagram posts and their pictures. */
@ApiTags('Storefront — Instagram')
@Public()
@Controller('storefront/instagram')
export class StorefrontInstagramController {
  constructor(private readonly posts: InstagramPostsService) {}

  @Get()
  @ApiOkResponse({ type: InstagramPostsResponseDto })
  async list(): Promise<InstagramPostsResponseDto> {
    return InstagramPostsResponseDto.fromPosts(await this.posts.list());
  }

  /**
   * A post's picture, as stored. It never changes (a new picture gets a new
   * id), so it may be kept for a year.
   */
  @Get('media/:id')
  @ApiProduces('image/jpeg', 'image/png', 'image/webp', 'image/gif')
  @ApiOkResponse({ description: 'The picture itself.' })
  async media(
    @Param('id') id: string,
    @Res() response: Response,
  ): Promise<void> {
    const picture = await this.posts.picture(id);
    response
      .status(200)
      .set({
        'Content-Type': picture.type,
        'Content-Length': String(picture.bytes.length),
        'Cache-Control': 'public, max-age=31536000, immutable',
      })
      .end(picture.bytes);
  }
}
