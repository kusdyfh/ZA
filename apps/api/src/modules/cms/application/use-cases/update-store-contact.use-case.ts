import { Inject, Injectable } from '@nestjs/common';
import { normalizeStoreContact, storeContactProblems } from '@za/shared';
import { StoreContext } from '../../../../infrastructure/store/store-context.service';
import { StoreContactInvalidError } from '../../domain/errors/cms.errors';
import {
  STORE_CONTACT_REPOSITORY,
  type StoreContactRepository,
} from '../../domain/repositories/store-contact.repository';
import type { StoreContactResult } from './get-store-contact.use-case';

/**
 * Replaces the store's contact details and social links with the ones sent,
 * tidied (numbers in international form, links made https). An empty field
 * is kept empty, so the storefront shows nothing for it. Anything that can't
 * be read is turned away, naming each problem.
 */
@Injectable()
export class UpdateStoreContactUseCase {
  constructor(
    @Inject(STORE_CONTACT_REPOSITORY)
    private readonly repository: StoreContactRepository,
    private readonly storeContext: StoreContext,
  ) {}

  async execute(input: Record<string, unknown>): Promise<StoreContactResult> {
    const problems = storeContactProblems(input);
    if (problems.length > 0) {
      throw new StoreContactInvalidError(problems);
    }
    const storeId = await this.storeContext.getCurrentStoreId();
    // Every field is sent on each save: one left out counts as cleared.
    const saved = await this.repository.save(
      storeId,
      normalizeStoreContact({
        email: '',
        phone: '',
        whatsapp: '',
        address: '',
        socials: [],
        ...input,
      }),
    );
    return {
      contact: normalizeStoreContact(saved.contact),
      updatedAt: saved.updatedAt,
    };
  }
}
