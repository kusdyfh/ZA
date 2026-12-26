import type { CollaborationField } from '@za/shared';
import { DomainError } from '../../../shared/errors/domain-error';

const WHAT_TO_CORRECT: Readonly<Record<CollaborationField, string>> = {
  email: 'Enter a valid email address.',
  account: 'Enter your username, or paste a link to your account.',
  followers: 'Choose how many followers you have.',
};

export class InvalidCollaborationRequestError extends DomainError {
  readonly code = 'COLLABORATION_REQUEST_INVALID';
  constructor(fields: readonly CollaborationField[]) {
    super(
      fields.map((field) => WHAT_TO_CORRECT[field]).join(' '),
      fields.map((field) => ({ field, message: WHAT_TO_CORRECT[field] })),
    );
  }
}

export class CollaborationNotFoundError extends DomainError {
  readonly code = 'COLLABORATION_NOT_FOUND';
  constructor() {
    super('This request is no longer here.');
  }
}
