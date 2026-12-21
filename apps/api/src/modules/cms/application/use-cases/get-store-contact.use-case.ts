import { Inject, Injectable } from '@nestjs/common';
import { normalizeStoreContact, type StoreContact } from '@za/shared';
import { StoreContext } from '../../../../infrastructure/store/store-context.service';
import {
  STORE_CONTACT_REPOSITORY,
  type StoreContactRepository,
} from '../../domain/repositories/store-contact.repository';

export interface StoreContactResult {
  /** The contacts: the defaults until they are first saved. */
  contact: StoreContact;
  /** Null until someone first saves them (the defaults are in use). */
  updatedAt: Date | null;
}

/** How customers reach the store — for the admin's Contact & social page and for every storefront page. */
@Injectable()
export class GetStoreContactUseCase {
  constructor(
    @Inject(STORE_CONTACT_REPOSITORY)
    private readonly repository: StoreContactRepository,
    private readonly storeContext: StoreContext,
  ) {}

  async execute(): Promise<StoreContactResult> {
    const storeId = await this.storeContext.getCurrentStoreId();
    const stored = await this.repository.find(storeId);
    return {
      contact: normalizeStoreContact(stored?.contact),
      updatedAt: stored?.updatedAt ?? null,
    };
  }
}
