import { IsString, MaxLength, MinLength } from 'class-validator';

/** Shared body shape for both /auth/refresh and /auth/logout. */
export class RefreshTokenDto {
  @IsString()
  @MinLength(1)
  @MaxLength(2048)
  refreshToken!: string;
}
