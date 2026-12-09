import { IsNotEmpty, IsString, Matches, MaxLength } from 'class-validator';
import { AuthPolicy } from '../../domain/policies/auth-policy';
import type { TwoFactorStatus } from '../use-cases/manage-two-factor.use-cases';
import type { TwoFactorSetup } from '../../domain/services/two-factor.service';

/** Six digits, optionally split by one space ("123 456") as authenticator apps show them. */
const CODE_PATTERN = /^\d{3} ?\d{3}$/;
const CODE_MESSAGE =
  'code must be the 6-digit code from your authenticator app';

export class TwoFactorLoginDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(2048)
  challengeToken!: string;

  @Matches(CODE_PATTERN, { message: CODE_MESSAGE })
  code!: string;
}

export class EnableTwoFactorDto {
  @Matches(CODE_PATTERN, { message: CODE_MESSAGE })
  code!: string;
}

export class DisableTwoFactorDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(128)
  password!: string;

  @Matches(CODE_PATTERN, { message: CODE_MESSAGE })
  code!: string;
}

/** What /auth/login returns instead of tokens when the account has two-step verification on. */
export class TwoFactorChallengeResponseDto {
  twoFactorRequired!: true;
  challengeToken!: string;
  /** Seconds the challenge stays valid. */
  expiresIn!: number;

  static create(challengeToken: string): TwoFactorChallengeResponseDto {
    const dto = new TwoFactorChallengeResponseDto();
    dto.twoFactorRequired = true;
    dto.challengeToken = challengeToken;
    dto.expiresIn = AuthPolicy.TWO_FACTOR_CHALLENGE_TTL_SECONDS;
    return dto;
  }
}

export class TwoFactorStatusResponseDto {
  enabled!: boolean;
  enabledAt!: Date | null;

  static fromStatus(status: TwoFactorStatus): TwoFactorStatusResponseDto {
    const dto = new TwoFactorStatusResponseDto();
    dto.enabled = status.enabled;
    dto.enabledAt = status.enabledAt;
    return dto;
  }
}

/** Shown once, while setting up; the secret is never readable again afterwards. */
export class TwoFactorSetupResponseDto {
  secret!: string;
  otpauthUrl!: string;
  qrCodeDataUrl!: string;

  static fromSetup(setup: TwoFactorSetup): TwoFactorSetupResponseDto {
    const dto = new TwoFactorSetupResponseDto();
    dto.secret = setup.secret;
    dto.otpauthUrl = setup.otpauthUrl;
    dto.qrCodeDataUrl = setup.qrCodeDataUrl;
    return dto;
  }
}
