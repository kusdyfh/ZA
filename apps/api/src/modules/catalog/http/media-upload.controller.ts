import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import {
  BadRequestException,
  Controller,
  Post,
  Req,
  UnsupportedMediaTypeException,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiConsumes,
  ApiCreatedResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Request } from 'express';
import { memoryStorage } from 'multer';
import type { AppConfig } from '../../../shared/config/configuration';
import { RequirePermission } from '../../../shared/decorators/require-permission.decorator';
import { PERMISSION_KEYS } from '../../identity/domain/constants/permissions.constants';
import { detectImageType } from '../../../shared/media/image-signature';

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;
const NOT_AN_IMAGE_MESSAGE = 'Only JPEG, PNG, WEBP or GIF images are allowed.';

/**
 * Local-disk file upload for product media. A stand-in for the
 * Cloudinary adapter planned in docs/02-FOLDER-STRUCTURE.md — returns a
 * public URL the existing Media tab form (url + altText + colorId) can
 * use as-is, so swapping in Cloudinary later only touches this file.
 *
 * Security review (Dec 2026): the file is held in memory (10 MB cap, one
 * file), its real type is read from its first bytes, and it is saved
 * under a random name with the extension of that real type — never the
 * uploader's file name or claimed Content-Type, so nothing but an image
 * can end up served from /uploads. Files go to UPLOAD_DIR/products.
 */
@ApiTags('Catalog — Product Media')
@ApiBearerAuth('access-token')
@Controller('catalog/media')
export class MediaUploadController {
  private readonly productsDir: string;

  constructor(configService: ConfigService) {
    this.productsDir = join(
      configService.getOrThrow<AppConfig>('app').uploadDir,
      'products',
    );
  }

  @Post('uploads')
  @RequirePermission(PERMISSION_KEYS.PRODUCTS_MANAGE)
  @ApiConsumes('multipart/form-data')
  @ApiCreatedResponse({
    description: 'File stored on local disk; public URL returned.',
  })
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: MAX_FILE_SIZE_BYTES, files: 1 },
      fileFilter: (_req, file, callback) => {
        // A cheap first check on the claimed type; the real check is below.
        if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
          callback(
            new UnsupportedMediaTypeException(NOT_AN_IMAGE_MESSAGE),
            false,
          );
          return;
        }
        callback(null, true);
      },
    }),
  )
  async upload(
    @UploadedFile() file: Express.Multer.File | undefined,
    @Req() req: Request,
  ): Promise<{ url: string }> {
    if (!file) {
      throw new BadRequestException('No file uploaded.');
    }
    const detected = detectImageType(file.buffer);
    if (!detected) {
      throw new UnsupportedMediaTypeException(NOT_AN_IMAGE_MESSAGE);
    }
    const filename = `${randomUUID()}.${detected.extension}`;
    await mkdir(this.productsDir, { recursive: true });
    await writeFile(join(this.productsDir, filename), file.buffer, {
      flag: 'wx',
    });
    return {
      url: `${req.protocol}://${req.get('host')}/uploads/products/${filename}`,
    };
  }
}
