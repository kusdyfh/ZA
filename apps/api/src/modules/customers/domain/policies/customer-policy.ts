import { isValidIraqCity, normalizeIraqiPhone } from '@za/shared';
import { isCommonPassword } from '../../../../shared/security/common-passwords';
import {
  InvalidAddressError,
  InvalidCustomerNameError,
  InvalidCustomerPhoneError,
  InvalidReviewError,
  WeakPasswordError,
} from '../errors/customer.errors';

export interface AddressInput {
  fullName: string;
  phone: string;
  line1: string;
  line2?: string | null;
  city: string;
  governorate: string;
  country: string;
}

/**
 * Every Customer business rule in one place — the epic's explicit
 * "keep all customer business rules centralized in CustomerPolicy" rule,
 * same discipline as every other module's central *Policy
 * (PasswordPolicy, ProductPolicy, InventoryPolicy, OrderPolicy, AuthPolicy).
 */
export class CustomerPolicy {
  /** Same length-over-complexity reasoning as staff's PasswordPolicy (docs/12-SECURITY-REVIEW.md §10). */
  static readonly PASSWORD_MIN_LENGTH = 10;

  static readonly REVIEW_BODY_MAX_LENGTH = 2000;

  /** Same TTL shape as staff auth (ADR 0017 §1) — a separate constant, not a shared import (ADR 0018 §1/§2). */
  static readonly ACCESS_TOKEN_TTL_SECONDS = 15 * 60;
  static readonly REFRESH_TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60;

  /**
   * Per-IP request limits for the public sign-in routes (@nestjs/throttler,
   * `ttl` in milliseconds), on top of the global 100 a minute. The "5
   * failed attempts" rule per email is LoginLockoutService's job.
   */
  static readonly LOGIN_RATE_LIMIT = { limit: 5, ttl: 60_000 } as const;
  static readonly REGISTER_RATE_LIMIT = { limit: 5, ttl: 15 * 60_000 } as const;
  static readonly REFRESH_RATE_LIMIT = { limit: 30, ttl: 60_000 } as const;
  static readonly PASSWORD_CHANGE_RATE_LIMIT = {
    limit: 10,
    ttl: 60_000,
  } as const;

  /**
   * A reset link staff send on WhatsApp: long enough to open it from the
   * chat, short enough that an old message is no use to anyone else.
   */
  static readonly PASSWORD_RESET_LINK_TTL_MINUTES = 30;
  /** Per IP, on the public route that sets a new password from a link. */
  static readonly PASSWORD_RESET_RATE_LIMIT = {
    limit: 10,
    ttl: 15 * 60_000,
  } as const;
  /** Staff search results shown at most. */
  static readonly STAFF_SEARCH_LIMIT = 10;

  static validateName(name: string): string {
    const trimmed = name.trim();
    if (!trimmed) {
      throw new InvalidCustomerNameError();
    }
    return trimmed;
  }

  /**
   * An account's phone, stored in one form (+9647XXXXXXXXX) so it matches the
   * phone an order is placed and verified with. Empty means "none".
   */
  static normalizePhone(raw: string | null | undefined): string | null {
    if (raw === null || raw === undefined || raw.trim() === '') return null;
    const normalized = normalizeIraqiPhone(raw);
    if (!normalized) {
      throw new InvalidCustomerPhoneError();
    }
    return normalized;
  }

  static validatePassword(plainPassword: string): void {
    if (plainPassword.length < CustomerPolicy.PASSWORD_MIN_LENGTH) {
      throw new WeakPasswordError(
        `Password must be at least ${CustomerPolicy.PASSWORD_MIN_LENGTH} characters long.`,
      );
    }
    if (isCommonPassword(plainPassword)) {
      throw new WeakPasswordError(
        'This password is too common. Choose a different one.',
      );
    }
  }

  /** Per docs/product/02-CUSTOMERS.md: line1/city/governorate/country required, phone in a standard format. */
  static assertValidAddress(input: AddressInput): void {
    if (!input.fullName.trim()) {
      throw new InvalidAddressError('Full name is required.');
    }
    if (!/^\+?[0-9][0-9\s-]{6,}$/.test(input.phone.trim())) {
      throw new InvalidAddressError('Phone must be a valid phone number.');
    }
    if (!input.line1.trim()) {
      throw new InvalidAddressError('Address line 1 is required.');
    }
    if (!input.city.trim()) {
      throw new InvalidAddressError('City is required.');
    }
    if (!input.governorate.trim()) {
      throw new InvalidAddressError('Governorate/region is required.');
    }
    if (!input.country.trim()) {
      throw new InvalidAddressError('Country is required.');
    }
    // Delivery is Iraq-only (product decision) — city must be one of the
    // governorate's own districts, not an arbitrary string paired with it.
    if (!isValidIraqCity(input.governorate, input.city)) {
      throw new InvalidAddressError(
        'City does not belong to the selected governorate.',
      );
    }
  }

  /** Rating required 1-5; body optional but capped, per docs/product/13-REVIEWS.md. */
  static assertValidReview(
    rating: number,
    body: string | null | undefined,
  ): void {
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      throw new InvalidReviewError(
        'Rating must be a whole number from 1 to 5.',
      );
    }
    if (body && body.length > CustomerPolicy.REVIEW_BODY_MAX_LENGTH) {
      throw new InvalidReviewError(
        `Review text must be at most ${CustomerPolicy.REVIEW_BODY_MAX_LENGTH} characters.`,
      );
    }
  }
}
