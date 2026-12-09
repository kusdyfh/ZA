import {
  createCipheriv,
  createDecipheriv,
  hkdfSync,
  randomBytes,
} from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { authenticator } from 'otplib';
import { toDataURL } from 'qrcode';
import type { AppConfig } from '../../../../shared/config/configuration';
import { AuthPolicy } from '../../domain/policies/auth-policy';
import type {
  TwoFactorService,
  TwoFactorSetup,
} from '../../domain/services/two-factor.service';

const ISSUER = 'ZA Store';
const STEP_SECONDS = 30;
const SECRET_FORMAT_VERSION = 'v1';

interface ChallengePayload {
  sub: string;
  type: 'two_factor';
}

/**
 * otplib (TOTP, 6 digits, 30-second steps, ±1 step of clock drift) plus
 * AES-256-GCM for the secret at rest. The key is TWO_FACTOR_ENCRYPTION_KEY,
 * or — when that isn't set — one derived (HKDF) from JWT_ACCESS_SECRET
 * under its own label, so it never equals the signing key itself.
 *
 * The challenge between the password and code steps is a JWT signed with
 * the staff access secret but typed `two_factor`, which JwtTokenService
 * refuses as an access token (and vice versa).
 */
@Injectable()
export class OtpTwoFactorService implements TwoFactorService {
  private readonly encryptionKey: Buffer;
  private readonly challengeSecret: string;
  private readonly totp = authenticator.clone({
    step: STEP_SECONDS,
    window: 1,
    digits: 6,
  });

  constructor(
    private readonly jwtService: JwtService,
    configService: ConfigService,
  ) {
    const appConfig = configService.getOrThrow<AppConfig>('app');
    this.challengeSecret = appConfig.jwtAccessSecret;
    this.encryptionKey = Buffer.from(
      hkdfSync(
        'sha256',
        appConfig.twoFactorEncryptionKey || appConfig.jwtAccessSecret,
        'za-store',
        'two-factor-secret-encryption',
        32,
      ),
    );
  }

  async createSetup(accountEmail: string): Promise<TwoFactorSetup> {
    const secret = this.totp.generateSecret();
    const otpauthUrl = this.totp.keyuri(accountEmail, ISSUER, secret);
    const qrCodeDataUrl = await toDataURL(otpauthUrl, {
      margin: 1,
      width: 240,
    });
    return { secret, otpauthUrl, qrCodeDataUrl };
  }

  matchCode(
    code: string,
    secret: string,
    now: Date = new Date(),
  ): number | null {
    const digits = code.replace(/\s+/g, '');
    if (!/^\d{6}$/.test(digits)) {
      return null;
    }
    const delta = this.totp
      .clone({ epoch: now.getTime() })
      .checkDelta(digits, secret);
    if (delta === null) {
      return null;
    }
    return Math.floor(now.getTime() / 1000 / STEP_SECONDS) + delta;
  }

  encryptSecret(secret: string): string {
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', this.encryptionKey, iv);
    const ciphertext = Buffer.concat([
      cipher.update(secret, 'utf8'),
      cipher.final(),
    ]);
    return [
      SECRET_FORMAT_VERSION,
      iv.toString('base64'),
      cipher.getAuthTag().toString('base64'),
      ciphertext.toString('base64'),
    ].join(':');
  }

  decryptSecret(stored: string): string {
    const [version, iv, tag, ciphertext] = stored.split(':');
    if (version !== SECRET_FORMAT_VERSION || !iv || !tag || !ciphertext) {
      throw new Error('Unrecognised two-factor secret format.');
    }
    const decipher = createDecipheriv(
      'aes-256-gcm',
      this.encryptionKey,
      Buffer.from(iv, 'base64'),
    );
    decipher.setAuthTag(Buffer.from(tag, 'base64'));
    return Buffer.concat([
      decipher.update(Buffer.from(ciphertext, 'base64')),
      decipher.final(),
    ]).toString('utf8');
  }

  signChallenge(adminUserId: string): Promise<string> {
    const payload: ChallengePayload = { sub: adminUserId, type: 'two_factor' };
    return this.jwtService.signAsync(payload, {
      secret: this.challengeSecret,
      expiresIn: AuthPolicy.TWO_FACTOR_CHALLENGE_TTL_SECONDS,
    });
  }

  async verifyChallenge(token: string): Promise<string | null> {
    try {
      const payload = await this.jwtService.verifyAsync<ChallengePayload>(
        token,
        {
          secret: this.challengeSecret,
        },
      );
      return payload.type === 'two_factor' && typeof payload.sub === 'string'
        ? payload.sub
        : null;
    } catch {
      return null;
    }
  }
}
