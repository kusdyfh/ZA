import { envValidationSchema } from './env.validation';
import configuration from './configuration';

const REQUIRED = {
  DATABASE_URL: 'postgresql://user:pass@localhost:5432/db',
  REDIS_URL: 'redis://localhost:6379',
  JWT_ACCESS_SECRET: 'a'.repeat(32),
  JWT_REFRESH_SECRET: 'b'.repeat(32),
  CUSTOMER_JWT_ACCESS_SECRET: 'c'.repeat(32),
  CUSTOMER_JWT_REFRESH_SECRET: 'd'.repeat(32),
};

describe('CHECKOUT_PHONE_VERIFICATION', () => {
  const original = { ...process.env };
  afterEach(() => {
    process.env = { ...original };
  });

  it('is required by default', () => {
    const result = envValidationSchema.validate(REQUIRED);
    expect(result.error).toBeUndefined();
    expect((result.value as { CHECKOUT_PHONE_VERIFICATION: string }).CHECKOUT_PHONE_VERIFICATION).toBe('required');
  });

  it('can be switched off for testing outside production', () => {
    const { error } = envValidationSchema.validate({
      ...REQUIRED,
      NODE_ENV: 'development',
      CHECKOUT_PHONE_VERIFICATION: 'off',
    });
    expect(error).toBeUndefined();
  });

  it('cannot be switched off in production — the API refuses to start', () => {
    const { error } = envValidationSchema.validate({
      ...REQUIRED,
      NODE_ENV: 'production',
      CHECKOUT_PHONE_VERIFICATION: 'off',
    });
    expect(error?.message).toBe('CHECKOUT_PHONE_VERIFICATION cannot be "off" in production.');
  });

  it('rejects any other value', () => {
    const { error } = envValidationSchema.validate({ ...REQUIRED, CHECKOUT_PHONE_VERIFICATION: 'no' });
    expect(error).toBeDefined();
  });

  it('is treated as required in production even if the value slipped through', () => {
    process.env.NODE_ENV = 'production';
    process.env.CHECKOUT_PHONE_VERIFICATION = 'off';
    expect(configuration().app.checkoutPhoneVerificationRequired).toBe(true);

    process.env.NODE_ENV = 'development';
    expect(configuration().app.checkoutPhoneVerificationRequired).toBe(false);
  });
});
