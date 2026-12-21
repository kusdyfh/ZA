import { Inject, Injectable } from '@nestjs/common';
import { StoreContext } from '../../../../infrastructure/store/store-context.service';
import type { Customer } from '../../domain/entities/customer.entity';
import { CustomerPolicy } from '../../domain/policies/customer-policy';
import { Email } from '../../domain/value-objects/email.vo';
import {
  CUSTOMER_REPOSITORY,
  type CustomerRepository,
} from '../../domain/repositories/customer.repository';
import {
  CUSTOMER_SEARCH_REPOSITORY,
  type CustomerSearchRepository,
} from '../../domain/repositories/customer-search.repository';

export interface SearchCustomersInput {
  /** An email, a phone number or a customer id. */
  query: string;
}

/**
 * Staff look a customer up by what the customer can tell them: their email
 * or phone number (as when they message on WhatsApp), or an id copied from
 * an order. Exact matches only.
 */
@Injectable()
export class SearchCustomersUseCase {
  constructor(
    @Inject(CUSTOMER_REPOSITORY) private readonly customers: CustomerRepository,
    @Inject(CUSTOMER_SEARCH_REPOSITORY)
    private readonly search: CustomerSearchRepository,
    private readonly storeContext: StoreContext,
  ) {}

  async execute(input: SearchCustomersInput): Promise<Customer[]> {
    const query = input.query.trim();
    if (!query) return [];
    const storeId = await this.storeContext.getCurrentStoreId();

    if (query.includes('@')) {
      let email: Email;
      try {
        email = Email.create(query);
      } catch {
        return [];
      }
      const customer = await this.customers.findByEmail(storeId, email);
      return customer ? [customer] : [];
    }

    if (/^[+\d][\d\s()-]*$/.test(query)) {
      let phone: string | null;
      try {
        phone = CustomerPolicy.normalizePhone(query);
      } catch {
        // Not an Iraqi mobile: look for the number as it was typed.
        phone = query.replace(/[\s()-]/g, '');
      }
      if (!phone) return [];
      return this.search.findByPhone(
        storeId,
        phone,
        CustomerPolicy.STAFF_SEARCH_LIMIT,
      );
    }

    const customer = await this.customers.findById(query);
    return customer && customer.storeId === storeId ? [customer] : [];
  }
}
