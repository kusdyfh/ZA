import { Inject, Injectable } from '@nestjs/common';
import {
  homepageTextLimit,
  homepageTextOverrides,
  normalizeHomepageTexts,
  overlongHomepageTexts,
} from '@za/shared';
import { StoreContext } from '../../../../infrastructure/store/store-context.service';
import { HomepageTextTooLongError } from '../../domain/errors/cms.errors';
import {
  HOMEPAGE_TEXTS_REPOSITORY,
  type HomepageTextsRepository,
} from '../../domain/repositories/homepage-texts.repository';
import type { HomepageTextsResult } from './get-homepage-texts.use-case';

/**
 * Replaces the store's homepage texts. A field left out or sent empty goes
 * back to its default; only the fields that differ from their default are
 * stored, so a later change to a default still reaches every field nobody
 * edited.
 */
@Injectable()
export class UpdateHomepageTextsUseCase {
  constructor(
    @Inject(HOMEPAGE_TEXTS_REPOSITORY)
    private readonly repository: HomepageTextsRepository,
    private readonly storeContext: StoreContext,
  ) {}

  async execute(input: Record<string, unknown>): Promise<HomepageTextsResult> {
    const overlong = overlongHomepageTexts(input);
    if (overlong.length > 0) {
      throw new HomepageTextTooLongError(
        overlong.map((key) => ({ key, limit: homepageTextLimit(key) })),
      );
    }
    const storeId = await this.storeContext.getCurrentStoreId();
    const saved = await this.repository.save(
      storeId,
      homepageTextOverrides(normalizeHomepageTexts(input)),
    );
    return {
      texts: normalizeHomepageTexts(saved.texts),
      updatedAt: saved.updatedAt,
    };
  }
}
