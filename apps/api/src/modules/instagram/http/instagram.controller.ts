import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiConsumes,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import { memoryStorage } from 'multer';
import { RequirePermission } from '../../../shared/decorators/require-permission.decorator';
import { PERMISSION_KEYS } from '../../identity/domain/constants/permissions.constants';
import {
  AddInstagramPostDto,
  FrameInstagramPostDto,
  InstagramPostsResponseDto,
} from '../application/instagram.dto';
import { InstagramPostsService } from '../application/instagram-posts.service';
import { INSTAGRAM_PICTURE_MAX_BYTES } from '../domain/instagram-post';

/** The admin's Instagram page — `CONTENT_MANAGE`, like the rest of the homepage's content. */
@ApiTags('CMS — Instagram')
@ApiBearerAuth('access-token')
@RequirePermission(PERMISSION_KEYS.CONTENT_MANAGE)
@Controller('cms/instagram')
export class InstagramController {
  constructor(private readonly posts: InstagramPostsService) {}

  @Get()
  @ApiOkResponse({ type: InstagramPostsResponseDto })
  async list(): Promise<InstagramPostsResponseDto> {
    return InstagramPostsResponseDto.fromPosts(await this.posts.list());
  }

  @Post('posts')
  @ApiConsumes('multipart/form-data')
  @ApiCreatedResponse({ type: InstagramPostsResponseDto })
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: INSTAGRAM_PICTURE_MAX_BYTES, files: 1 },
    }),
  )
  async add(
    @Body() dto: AddInstagramPostDto,
    @UploadedFile() file: Express.Multer.File | undefined,
  ): Promise<InstagramPostsResponseDto> {
    return InstagramPostsResponseDto.fromPosts(
      await this.posts.add(dto.link, file?.buffer, dto.framing ?? null),
    );
  }

  @Patch('posts/:id')
  @ApiOkResponse({ type: InstagramPostsResponseDto })
  async frame(
    @Param('id') id: string,
    @Body() dto: FrameInstagramPostDto,
  ): Promise<InstagramPostsResponseDto> {
    return InstagramPostsResponseDto.fromPosts(
      await this.posts.frame(id, dto.framing),
    );
  }

  @Delete('posts/:id')
  @ApiOkResponse({ type: InstagramPostsResponseDto })
  async remove(@Param('id') id: string): Promise<InstagramPostsResponseDto> {
    return InstagramPostsResponseDto.fromPosts(await this.posts.remove(id));
  }
}
