import { Inject, Injectable } from '@nestjs/common';
import { normalizeStoreFonts, type StoreFonts } from '@za/shared';
import { StoreContext } from '../../../../infrastructure/store/store-context.service';
import {
  STORE_FONTS_REPOSITORY,
  type StoreFontsRepository,
} from '../../domain/repositories/store-fonts.repository';

export interface StoreFontsResult {
  /** The Arabic font of every role, the default wherever nothing was saved. */
  fonts: StoreFonts;
  /** Null until someone first saves a choice (the defaults are in use). */
  updatedAt: Date | null;
}

/** The store's Arabic fonts — for the admin's Store fonts page and for every storefront page. */
@Injectable()
export class GetStoreFontsUseCase {
  constructor(
    @Inject(STORE_FONTS_REPOSITORY)
    private readonly repository: StoreFontsRepository,
    private readonly storeContext: StoreContext,
  ) {}

  async execute(): Promise<StoreFontsResult> {
    const storeId = await this.storeContext.getCurrentStoreId();
    const stored = await this.repository.find(storeId);
    return {
      fonts: normalizeStoreFonts(stored?.fonts),
      updatedAt: stored?.updatedAt ?? null,
    };
  }
}
