export interface Customer {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  marketingOptIn: boolean;
  cartToken: string;
  createdAt: string;
  updatedAt: string;
}

/** One row of the list of everyone who signed up. */
export interface CustomerListItem {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  marketingOptIn: boolean;
  /** Orders placed while signed in, cancelled ones included. */
  orderCount: number;
  createdAt: string;
}
