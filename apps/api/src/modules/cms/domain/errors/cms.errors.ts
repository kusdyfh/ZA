import type { BrandStoryProblem, StoreContactProblem } from '@za/shared';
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

/** What each kind of brand-story problem says, for the error's details. */
function describeBrandStoryProblem(problem: BrandStoryProblem): string {
  switch (problem.problem) {
    case 'tooLong':
      return `Must be at most ${problem.limit} characters.`;
    case 'noPages':
      return 'The story needs at least one page.';
    case 'tooManyPages':
      return `The story can have at most ${problem.limit} pages.`;
    case 'emptyPage':
      return 'A page needs a title or a text.';
  }
}

/** A brand story that can't be saved as it is (the admin's form stops this before it is sent). */
export class BrandStoryInvalidError extends DomainError {
  readonly code = 'BRAND_STORY_INVALID';
  constructor(problems: ReadonlyArray<BrandStoryProblem>) {
    super(
      "The brand story can't be saved as it is.",
      problems.map((problem) => ({
        field: `story.${problem.field}`,
        message: describeBrandStoryProblem(problem),
      })),
    );
  }
}

/** What each kind of contact problem says, for the error's details. */
function describeStoreContactProblem(problem: StoreContactProblem): string {
  switch (problem.problem) {
    case 'invalidEmail':
      return 'Must be an email address.';
    case 'invalidPhone':
      return 'Must be a phone number: an Iraqi mobile, or any number with its country code.';
    case 'tooLong':
      return `Must be at most ${problem.limit} characters.`;
    case 'unknownPlatform':
      return 'Not one of the social networks on offer.';
    case 'invalidLink':
      return "Must be a link to a profile on this network, or the profile's username.";
    case 'duplicate':
      return 'This network is already linked.';
    case 'tooMany':
      return `At most ${problem.limit} links.`;
  }
}

/** Contact details or social links that can't be saved (the admin's form stops this before it is sent). */
export class StoreContactInvalidError extends DomainError {
  readonly code = 'STORE_CONTACT_INVALID';
  constructor(problems: ReadonlyArray<StoreContactProblem>) {
    super(
      "The contact details can't be saved as they are.",
      problems.map((problem) => ({
        field: `contact.${problem.field}`,
        message: describeStoreContactProblem(problem),
      })),
    );
  }
}
