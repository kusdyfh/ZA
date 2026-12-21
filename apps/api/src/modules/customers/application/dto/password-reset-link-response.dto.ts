import type { CreatePasswordResetLinkResult } from '../use-cases/create-password-reset-link.use-case';

/**
 * For the staff member who will send the link on WhatsApp. `token` goes in
 * the storefront's /reset-password link; `phone` is the only number it may
 * be sent to.
 */
export class PasswordResetLinkResponseDto {
  token!: string;
  expiresAt!: Date;
  phone!: string;

  static create(
    result: CreatePasswordResetLinkResult,
  ): PasswordResetLinkResponseDto {
    const dto = new PasswordResetLinkResponseDto();
    dto.token = result.token;
    dto.expiresAt = result.expiresAt;
    dto.phone = result.phone;
    return dto;
  }
}
