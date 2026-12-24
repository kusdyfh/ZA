import type {
  CustomerDirectoryFilter,
  CustomerDirectorySort,
} from '../services/customer-directory-query';

export const CUSTOMER_DIRECTORY_REPOSITORY = Symbol(
  'CUSTOMER_DIRECTORY_REPOSITORY',
);

/** One account in the staff's list of everyone who signed up. */
export interface CustomerDirectoryEntry {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  marketingOptIn: boolean;
  /** Orders placed while signed in to this account, cancelled ones included. */
  orderCount: number;
  createdAt: Date;
}

export interface CustomerDirectoryQuery {
  storeId: string;
  /** Null lists every account. */
  filter: CustomerDirectoryFilter | null;
  sort: CustomerDirectorySort;
  skip: number;
  take: number;
}

export interface CustomerDirectoryPage {
  entries: CustomerDirectoryEntry[];
  /** How many accounts match, across all pages. */
  total: number;
}

/** The store's customer accounts, a page at a time, for staff. */
export interface CustomerDirectoryRepository {
  list(query: CustomerDirectoryQuery): Promise<CustomerDirectoryPage>;
}
