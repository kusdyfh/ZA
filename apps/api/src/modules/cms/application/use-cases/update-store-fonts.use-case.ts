import { Inject, Injectable } from '@nestjs/common';
import {
  normalizeStoreFonts,
  storeFontOverrides,
  type StoreFonts,
} from '@za/shared';
import { StoreContext } from '../../../../infrastructure/store/store-context.service';
import {
  STORE_FONTS_REPOSITORY,
  type StoreFontsRepository,
} from '../../domain/repositories/store-fonts.repository';
import type { StoreFontsResult } from './get-store-fonts.use-case';

/**
 * Replaces the store's Arabic fonts (the request was already checked: every
 * role names a font offered for it). Only the roles that differ from their
 * default are stored, so a later change to a default still reaches every
 * store that kept it.
 */
@Injectable()
export class UpdateStoreFontsUseCase {
  constructor(
    @Inject(STORE_FONTS_REPOSITORY)
    private readonly repository: StoreFontsRepository,
    private readonly storeContext: StoreContext,
  ) {}

  async execute(fonts: StoreFonts): Promise<StoreFontsResult> {
    const storeId = await this.storeContext.getCurrentStoreId();
    const saved = await this.repository.save(
      storeId,
      storeFontOverrides(normalizeStoreFonts(fonts)),
    );
    return {
      fonts: normalizeStoreFonts(saved.fonts),
      updatedAt: saved.updatedAt,
    };
  }
}
