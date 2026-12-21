export const CUSTOMER_PASSWORD_RESET_TOKEN_REPOSITORY = Symbol(
  'CUSTOMER_PASSWORD_RESET_TOKEN_REPOSITORY',
);

export interface CustomerPasswordResetLink {
  id: string;
  customerId: string;
  expiresAt: Date;
  usedAt: Date | null;
}

export interface CreateCustomerPasswordResetLinkData {
  customerId: string;
  tokenHash: string;
  createdById: string;
  expiresAt: Date;
}

export interface CustomerPasswordResetTokenRepository {
  /** Saves a new link and cancels the customer's earlier unused ones, together. */
  replaceForCustomer(data: CreateCustomerPasswordResetLinkData): Promise<void>;
  findByTokenHash(tokenHash: string): Promise<CustomerPasswordResetLink | null>;
  /**
   * Marks the link used if it still isn't. False when another request used
   * it first, so a link can never set two passwords.
   */
  claim(id: string, usedAt: Date): Promise<boolean>;
}
