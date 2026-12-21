import type { Customer } from '../entities/customer.entity';

export const CUSTOMER_SEARCH_REPOSITORY = Symbol('CUSTOMER_SEARCH_REPOSITORY');

/** Staff look-ups that can match more than one account. */
export interface CustomerSearchRepository {
  findByPhone(
    storeId: string,
    phone: string,
    limit: number,
  ): Promise<Customer[]>;
}
