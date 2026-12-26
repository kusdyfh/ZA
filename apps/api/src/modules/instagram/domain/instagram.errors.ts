import { DomainError } from '../../../shared/errors/domain-error';

export class InvalidInstagramLinkError extends DomainError {
  readonly code = 'INSTAGRAM_LINK_INVALID';
  constructor() {
    super(
      'This is not a link to an Instagram post. Open the post, choose "Copy link" and paste it here.',
    );
  }
}

export class InvalidInstagramPictureError extends DomainError {
  readonly code = 'INSTAGRAM_PICTURE_INVALID';
  constructor() {
    super('Choose a JPEG, PNG, WEBP or GIF picture.');
  }
}

export class InstagramPostNotFoundError extends DomainError {
  readonly code = 'INSTAGRAM_POST_NOT_FOUND';
  constructor() {
    super('This Instagram post is not shown on the store.');
  }
}
