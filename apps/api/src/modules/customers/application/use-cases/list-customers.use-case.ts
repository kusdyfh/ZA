import { Inject, Injectable } from '@nestjs/common';
import { StoreContext } from '../../../../infrastructure/store/store-context.service';
import {
  CUSTOMER_DIRECTORY_REPOSITORY,
  type CustomerDirectoryEntry,
  type CustomerDirectoryRepository,
} from '../../domain/repositories/customer-directory.repository';
import {
  readCustomerSearch,
  readCustomerSort,
} from '../../domain/services/customer-directory-query';

export interface ListCustomersInput {
  /** A name, an email, a phone number or an account id; empty lists everyone. */
  search?: string;
  /** `field:direction` — createdAt (the default, newest first), name, email or orderCount. */
  sort?: string;
  page: number;
  limit: number;
}

export interface ListCustomersResult {
  entries: CustomerDirectoryEntry[];
  total: number;
  page: number;
  limit: number;
}

const MAX_LIMIT = 100;

/**
 * Every account that signed up on the store, a page at a time, for the
 * staff who help customers (docs/product/02-CUSTOMERS.md).
 */
@Injectable()
export class ListCustomersUseCase {
  constructor(
    @Inject(CUSTOMER_DIRECTORY_REPOSITORY)
    private readonly directory: CustomerDirectoryRepository,
    private readonly storeContext: StoreContext,
  ) {}

  async execute(input: ListCustomersInput): Promise<ListCustomersResult> {
    const page = Math.max(1, Math.floor(input.page) || 1);
    const limit = Math.min(
      MAX_LIMIT,
      Math.max(1, Math.floor(input.limit) || 1),
    );
    const storeId = await this.storeContext.getCurrentStoreId();
    const { entries, total } = await this.directory.list({
      storeId,
      filter: readCustomerSearch(input.search),
      sort: readCustomerSort(input.sort),
      skip: (page - 1) * limit,
      take: limit,
    });
    return { entries, total, page, limit };
  }
}
