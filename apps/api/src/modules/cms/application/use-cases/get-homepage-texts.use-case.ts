import { Inject, Injectable } from '@nestjs/common';
import { normalizeHomepageTexts, type HomepageTexts } from '@za/shared';
import { StoreContext } from '../../../../infrastructure/store/store-context.service';
import {
  HOMEPAGE_TEXTS_REPOSITORY,
  type HomepageTextsRepository,
} from '../../domain/repositories/homepage-texts.repository';

export interface HomepageTextsResult {
  /** Every field, with its default wherever nothing was saved. */
  texts: HomepageTexts;
  /** Null until someone first saves the texts (the defaults are in use). */
  updatedAt: Date | null;
}

/** The store's homepage texts — for the admin's editor and for the storefront's homepage. */
@Injectable()
export class GetHomepageTextsUseCase {
  constructor(
    @Inject(HOMEPAGE_TEXTS_REPOSITORY)
    private readonly repository: HomepageTextsRepository,
    private readonly storeContext: StoreContext,
  ) {}

  async execute(): Promise<HomepageTextsResult> {
    const storeId = await this.storeContext.getCurrentStoreId();
    const stored = await this.repository.find(storeId);
    return {
      texts: normalizeHomepageTexts(stored?.texts),
      updatedAt: stored?.updatedAt ?? null,
    };
  }
}
