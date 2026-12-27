import type { DollSettingsProblem } from '@za/shared';
import { DomainError } from '../../../shared/errors/domain-error';

const describe = (problem: DollSettingsProblem): string =>
  problem.problem === 'tooLong'
    ? `Must be at most ${problem.limit} characters.`
    : 'Must be a whole number: dinars above zero, a percentage from 1 to 100, or the price itself.';

/** Doll settings that can't be saved as they are (the admin's form stops this before it is sent). */
export class DollSettingsInvalidError extends DomainError {
  readonly code = 'DOLL_SETTINGS_INVALID';
  constructor(problems: readonly DollSettingsProblem[]) {
    super(
      "The dolls' settings can't be saved as they are.",
      problems.map((problem) => ({
        field: `settings.${problem.field}`,
        message: describe(problem),
      })),
    );
  }
}
