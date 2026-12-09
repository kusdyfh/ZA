import { JwtService } from '@nestjs/jwt';
import type { ConfigService } from '@nestjs/config';
import { authenticator } from 'otplib';
import { OtpTwoFactorService } from './otp-two-factor.service';

function buildService(twoFactorEncryptionKey = ''): OtpTwoFactorService {
  const config = {
    getOrThrow: jest.fn().mockReturnValue({
      jwtAccessSecret: 'a'.repeat(40),
      twoFactorEncryptionKey,
    }),
  } as unknown as ConfigService;
  return new OtpTwoFactorService(new JwtService({}), config);
}

describe('OtpTwoFactorService', () => {
  const service = buildService();

  it('creates a setup an authenticator app can scan', async () => {
    const setup = await service.createSetup('staff@example.com');

    expect(setup.secret).toMatch(/^[A-Z2-7]+$/);
    expect(setup.otpauthUrl).toContain(
      'otpauth://totp/ZA%20Store:staff%40example.com',
    );
    expect(setup.qrCodeDataUrl).toMatch(/^data:image\/png;base64,/);
  });

  it('matches the current code (spaces allowed) and returns its time step', () => {
    const secret = authenticator.generateSecret();
    const now = new Date();
    const code = authenticator.clone({ epoch: now.getTime() }).generate(secret);

    const step = service.matchCode(
      `${code.slice(0, 3)} ${code.slice(3)}`,
      secret,
      now,
    );

    expect(step).toBe(Math.floor(now.getTime() / 30_000));
  });

  it('accepts the previous step for clock drift, but not a code two steps old', () => {
    const secret = authenticator.generateSecret();
    const now = new Date();
    const previous = authenticator
      .clone({ epoch: now.getTime() - 30_000 })
      .generate(secret);
    const stale = authenticator
      .clone({ epoch: now.getTime() - 90_000 })
      .generate(secret);

    expect(service.matchCode(previous, secret, now)).toBe(
      Math.floor(now.getTime() / 30_000) - 1,
    );
    if (stale !== previous) {
      expect(service.matchCode(stale, secret, now)).toBeNull();
    }
  });

  it('rejects anything that is not six digits', () => {
    const secret = authenticator.generateSecret();
    expect(service.matchCode('12345', secret)).toBeNull();
    expect(service.matchCode('abcdef', secret)).toBeNull();
  });

  it('encrypts the secret so the stored value is not the secret, and decrypts it back', () => {
    const encrypted = service.encryptSecret('JBSWY3DPEHPK3PXP');

    expect(encrypted).not.toContain('JBSWY3DPEHPK3PXP');
    expect(service.encryptSecret('JBSWY3DPEHPK3PXP')).not.toBe(encrypted);
    expect(service.decryptSecret(encrypted)).toBe('JBSWY3DPEHPK3PXP');
  });

  it('cannot decrypt with a different key', () => {
    const encrypted = service.encryptSecret('JBSWY3DPEHPK3PXP');
    const other = buildService('b'.repeat(40));

    expect(() => other.decryptSecret(encrypted)).toThrow();
  });

  it('round-trips a challenge, and refuses tampered or foreign tokens', async () => {
    const challenge = await service.signChallenge('user-1');

    await expect(service.verifyChallenge(challenge)).resolves.toBe('user-1');
    await expect(service.verifyChallenge(`${challenge}x`)).resolves.toBeNull();
    const accessLike = await new JwtService({}).signAsync(
      { sub: 'user-1', type: 'access' },
      { secret: 'a'.repeat(40) },
    );
    await expect(service.verifyChallenge(accessLike)).resolves.toBeNull();
  });
});
