import { Inject, Injectable } from '@nestjs/common';
import {
  dollSettingsProblems,
  normalizeDollSettings,
  type DollSettings,
} from '@za/shared';
import { StoreContext } from '../../../infrastructure/store/store-context.service';
import { DollSettingsInvalidError } from '../domain/doll.errors';
import {
  DOLL_SETTINGS_REPOSITORY,
  type DollSettingsRepository,
  type StoredDollSettings,
} from '../domain/doll-settings.repository';

export interface DollSettingsResult {
  /** Complete: the default ones until they are first saved. */
  settings: DollSettings;
  /** Null until someone first saves them (the defaults are in use). */
  updatedAt: Date | null;
}

const toResult = (stored: StoredDollSettings | null): DollSettingsResult => ({
  settings: normalizeDollSettings(stored?.settings),
  updatedAt: stored?.updatedAt ?? null,
});

/** The words around the store's dolls and what a doll bought with a scrub costs less. */
@Injectable()
export class DollSettingsService {
  constructor(
    @Inject(DOLL_SETTINGS_REPOSITORY)
    private readonly repository: DollSettingsRepository,
    private readonly storeContext: StoreContext,
  ) {}

  async get(): Promise<DollSettingsResult> {
    const storeId = await this.storeContext.getCurrentStoreId();
    return toResult(await this.repository.find(storeId));
  }

  /**
   * Replaces the settings with the ones sent, tidied as they are shown. A
   * text over its limit or a discount that makes no sense turns them away
   * whole, naming each problem.
   */
  async update(input: Record<string, unknown>): Promise<DollSettingsResult> {
    const problems = dollSettingsProblems(input);
    if (problems.length > 0) {
      throw new DollSettingsInvalidError(problems);
    }
    const storeId = await this.storeContext.getCurrentStoreId();
    return toResult(
      await this.repository.save(storeId, normalizeDollSettings(input)),
    );
  }
}
