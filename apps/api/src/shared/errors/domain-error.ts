import type { ApiErrorDetail } from '@za/types';

/**
 * Base class for every domain error across every module. Each concrete
 * error carries a stable `code`, matching the error-code-registry intent
 * from docs/v2/08-API-REVIEW.md §7 — HTTP mapping happens once a
 * controller layer exists (a later epic); for now these are caught and
 * asserted on directly in tests and application-layer code.
 *
 * `details` is optional: an error that validates a whole set at once (a
 * product's variants, say) lists every problem it found, each naming the
 * field it is about, so a client can show them all in place.
 */
export abstract class DomainError extends Error {
  abstract readonly code: string;
  readonly details?: ApiErrorDetail[];

  constructor(message: string, details?: ApiErrorDetail[]) {
    super(message);
    this.name = new.target.name;
    if (details && details.length > 0) {
      this.details = details;
    }
  }
}
