import { ConfigService } from '@nestjs/config';
import type { AppConfig } from '../../../shared/config/configuration';

export const CHECKOUT_SETTINGS = Symbol('CHECKOUT_SETTINGS');

/** Store-wide checkout rules that come from configuration rather than the database. */
export interface CheckoutSettings {
  /**
   * Whether an order needs a WhatsApp-verified phone. Can only be switched
   * off outside production (CHECKOUT_PHONE_VERIFICATION=off, for a testing
   * phase) — see shared/config/env.validation.ts.
   */
  phoneVerificationRequired: boolean;
}

export const checkoutSettingsProvider = {
  provide: CHECKOUT_SETTINGS,
  inject: [ConfigService],
  useFactory: (config: ConfigService): CheckoutSettings => ({
    phoneVerificationRequired: config.getOrThrow<AppConfig>('app').checkoutPhoneVerificationRequired,
  }),
};
