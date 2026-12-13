import { DomainError } from '../../../../shared/errors/domain-error';

export class CmsPageNotFoundError extends DomainError {
  readonly code = 'CMS_PAGE_NOT_FOUND';
  constructor(slug: string) {
    super(`CMS page "${slug}" was not found.`);
  }
}

/** A homepage text longer than its field allows (the admin's form stops this before it is sent). */
export class HomepageTextTooLongError extends DomainError {
  readonly code = 'HOMEPAGE_TEXT_TOO_LONG';
  constructor(fields: ReadonlyArray<{ key: string; limit: number }>) {
    super(
      'Some homepage texts are longer than allowed.',
      fields.map(({ key, limit }) => ({
        field: `texts.${key}`,
        message: `Must be at most ${limit} characters.`,
      })),
    );
  }
}
