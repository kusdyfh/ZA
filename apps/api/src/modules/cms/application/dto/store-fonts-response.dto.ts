import { ApiProperty } from '@nestjs/swagger';
import type { StoreFonts } from '@za/shared';
import type { StoreFontsResult } from '../use-cases/get-store-fonts.use-case';
import { StoreFontsDto } from './update-store-fonts.dto';

/** What the storefront reads: the fonts only. */
export class PublicStoreFontsResponseDto {
  @ApiProperty({ type: StoreFontsDto })
  fonts!: StoreFonts;

  static fromResult(
    this: void,
    result: StoreFontsResult,
  ): PublicStoreFontsResponseDto {
    return Object.assign(new PublicStoreFontsResponseDto(), {
      fonts: result.fonts,
    });
  }
}

/** What the admin's Store fonts page reads: the fonts and when they were last saved. */
export class StoreFontsResponseDto {
  @ApiProperty({ type: StoreFontsDto })
  fonts!: StoreFonts;

  @ApiProperty({
    nullable: true,
    description: 'Null while the default fonts are in use (never saved).',
  })
  updatedAt!: string | null;

  static fromResult(
    this: void,
    result: StoreFontsResult,
  ): StoreFontsResponseDto {
    return Object.assign(new StoreFontsResponseDto(), {
      fonts: result.fonts,
      updatedAt: result.updatedAt ? result.updatedAt.toISOString() : null,
    });
  }
}
