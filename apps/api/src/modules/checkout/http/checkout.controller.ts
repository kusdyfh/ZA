import { Body, Controller, Get, Inject, Post } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Throttle } from '@nestjs/throttler';
import { ApiCreatedResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { RequestPhoneVerificationUseCase } from '../application/use-cases/request-phone-verification.use-case';
import { ConfirmPhoneVerificationUseCase } from '../application/use-cases/confirm-phone-verification.use-case';
import { RequestPhoneVerificationDto } from '../application/dto/request-phone-verification.dto';
import { ConfirmPhoneVerificationDto } from '../application/dto/confirm-phone-verification.dto';
import {
  ConfirmPhoneVerificationResponseDto,
  RequestPhoneVerificationResponseDto,
} from '../application/dto/phone-verification-response.dto';
import { Public } from '../../../shared/decorators/public.decorator';
import type { AppConfig } from '../../../shared/config/configuration';
import { CHECKOUT_SETTINGS, type CheckoutSettings } from '../application/checkout-settings';

/** One resend per minute per phone (enforced in the use-case too); this caps total requests per IP regardless of phone. */
const PHONE_VERIFICATION_REQUEST_RATE_LIMIT = { limit: 5, ttlMs: 60_000 };
const PHONE_VERIFICATION_CONFIRM_RATE_LIMIT = { limit: 10, ttlMs: 60_000 };

/**
 * Public checkout helpers — docs/product/08-CHECKOUT.md: the settings the
 * storefront's checkout needs and the WhatsApp phone verification.
 *
 * Placing an order is not here any more: guest checkout ended (product
 * decision), so orders are placed from the customer's account —
 * `POST /v1/customers/me/orders` (CustomerCheckoutController). The public
 * `place-order` and `card-sessions` routes were removed with it; card
 * payment is not offered (Cash on Delivery only) and
 * InitiateCardCheckoutUseCase is kept for when it is.
 */
@ApiTags('Checkout')
@Public()
@Controller('checkout')
export class CheckoutController {
  constructor(
    private readonly requestPhoneVerification: RequestPhoneVerificationUseCase,
    private readonly confirmPhoneVerification: ConfirmPhoneVerificationUseCase,
    private readonly configService: ConfigService,
    @Inject(CHECKOUT_SETTINGS) private readonly settings: CheckoutSettings,
  ) {}

  /** What the storefront's checkout should ask for — e.g. whether to show the WhatsApp code step. */
  @Get('settings')
  @ApiOkResponse({ description: '{ phoneVerificationRequired: boolean }' })
  getSettings(): CheckoutSettings {
    return { phoneVerificationRequired: this.settings.phoneVerificationRequired };
  }

  @Throttle({ default: PHONE_VERIFICATION_REQUEST_RATE_LIMIT })
  @Post('phone-verification/request')
  @ApiCreatedResponse({ type: RequestPhoneVerificationResponseDto })
  async requestPhoneVerificationCode(
    @Body() dto: RequestPhoneVerificationDto,
  ): Promise<RequestPhoneVerificationResponseDto> {
    const appConfig = this.configService.getOrThrow<AppConfig>('app');
    const result = await this.requestPhoneVerification.execute({
      phone: dto.phone,
      revealCode: appConfig.nodeEnv !== 'production',
    });
    return RequestPhoneVerificationResponseDto.fromResult(result);
  }

  @Throttle({ default: PHONE_VERIFICATION_CONFIRM_RATE_LIMIT })
  @Post('phone-verification/confirm')
  @ApiCreatedResponse({ type: ConfirmPhoneVerificationResponseDto })
  async confirmPhoneVerificationCode(
    @Body() dto: ConfirmPhoneVerificationDto,
  ): Promise<ConfirmPhoneVerificationResponseDto> {
    const result = await this.confirmPhoneVerification.execute(dto);
    return ConfirmPhoneVerificationResponseDto.fromResult(result);
  }
}
