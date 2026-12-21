import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Request } from 'express';
import { ApiBearerAuth, ApiCreatedResponse, ApiTags } from '@nestjs/swagger';
import { Public } from '../../../shared/decorators/public.decorator';
import { CustomerAuthGuard } from '../../../shared/guards/customer-auth.guard';
import { RegisterCustomerUseCase } from '../application/use-cases/register-customer.use-case';
import { CustomerLoginUseCase } from '../application/use-cases/customer-login.use-case';
import { RefreshCustomerTokenUseCase } from '../application/use-cases/refresh-customer-token.use-case';
import { LogoutCustomerUseCase } from '../application/use-cases/logout-customer.use-case';
import { RegisterCustomerDto } from '../application/dto/register-customer.dto';
import { CustomerLoginDto } from '../application/dto/customer-login.dto';
import { CustomerRefreshTokenDto } from '../application/dto/customer-refresh-token.dto';
import { CustomerAuthTokensResponseDto } from '../application/dto/customer-auth-tokens-response.dto';
import { CustomerPolicy } from '../domain/policies/customer-policy';
import { ResetCustomerPasswordUseCase } from '../application/use-cases/reset-customer-password.use-case';
import { ResetCustomerPasswordDto } from '../application/dto/reset-customer-password.dto';
import { SecurityEventLogger } from '../../../infrastructure/security/security-event-logger';

/**
 * Customer registration/login — ADR 0018 §2. Fully `@Public()`; `logout`
 * additionally requires a valid customer access token (it's the caller's
 * own session being revoked). Each public route has its own per-IP limit,
 * and sign-in also has the per-email lockout (LoginLockoutService).
 */
@ApiTags('Customers — Auth')
@Public()
@Controller('customers/auth')
export class CustomerAuthController {
  constructor(
    private readonly registerCustomer: RegisterCustomerUseCase,
    private readonly customerLogin: CustomerLoginUseCase,
    private readonly refreshCustomerToken: RefreshCustomerTokenUseCase,
    private readonly logoutCustomer: LogoutCustomerUseCase,
    private readonly resetCustomerPassword: ResetCustomerPasswordUseCase,
    private readonly securityEvents: SecurityEventLogger,
  ) {}

  @Throttle({ default: CustomerPolicy.REGISTER_RATE_LIMIT })
  @Post('register')
  @ApiCreatedResponse({ type: CustomerAuthTokensResponseDto })
  async register(
    @Body() dto: RegisterCustomerDto,
  ): Promise<CustomerAuthTokensResponseDto> {
    const result = await this.registerCustomer.execute(dto);
    return CustomerAuthTokensResponseDto.fromTokens(
      result.accessToken,
      result.refreshToken,
      result.customer,
    );
  }

  @Throttle({ default: CustomerPolicy.LOGIN_RATE_LIMIT })
  @Post('login')
  @ApiCreatedResponse({ type: CustomerAuthTokensResponseDto })
  async login(
    @Body() dto: CustomerLoginDto,
    @Req() request: Request,
  ): Promise<CustomerAuthTokensResponseDto> {
    const result = await this.customerLogin.execute({
      ...dto,
      ipAddress: request.ip ?? null,
    });
    return CustomerAuthTokensResponseDto.fromTokens(
      result.accessToken,
      result.refreshToken,
      result.customer,
    );
  }

  @Throttle({ default: CustomerPolicy.REFRESH_RATE_LIMIT })
  @Post('refresh')
  @ApiCreatedResponse({ type: CustomerAuthTokensResponseDto })
  async refresh(
    @Body() dto: CustomerRefreshTokenDto,
  ): Promise<CustomerAuthTokensResponseDto> {
    const result = await this.refreshCustomerToken.execute({
      refreshToken: dto.refreshToken,
    });
    return CustomerAuthTokensResponseDto.fromTokens(
      result.accessToken,
      result.refreshToken,
    );
  }

  /** Sets a new password from a staff-created reset link (sent on WhatsApp). */
  @Throttle({ default: CustomerPolicy.PASSWORD_RESET_RATE_LIMIT })
  @Post('reset-password')
  @HttpCode(HttpStatus.NO_CONTENT)
  async resetPassword(
    @Body() dto: ResetCustomerPasswordDto,
    @Req() request: Request,
  ): Promise<void> {
    const result = await this.resetCustomerPassword.execute(dto);
    this.securityEvents.record('password.reset_completed', {
      actorType: 'CUSTOMER',
      userId: result.customerId,
      ipAddress: request.ip ?? null,
    });
  }

  @ApiBearerAuth('customer-access-token')
  @UseGuards(CustomerAuthGuard)
  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  async logout(@Body() dto: CustomerRefreshTokenDto): Promise<void> {
    await this.logoutCustomer.execute({ refreshToken: dto.refreshToken });
  }
}
