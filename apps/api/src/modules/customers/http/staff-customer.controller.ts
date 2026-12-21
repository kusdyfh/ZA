import { Controller, Get, Param, Post, Query, Req } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Request } from 'express';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { ActorRef } from '@za/types';
import { CurrentActor } from '../../../shared/decorators/current-actor.decorator';
import { SecurityEventLogger } from '../../../infrastructure/security/security-event-logger';
import { CreatePasswordResetLinkUseCase } from '../application/use-cases/create-password-reset-link.use-case';
import { SearchCustomersUseCase } from '../application/use-cases/search-customers.use-case';
import { SearchCustomersQueryDto } from '../application/dto/search-customers-query.dto';
import { PasswordResetLinkResponseDto } from '../application/dto/password-reset-link-response.dto';
import { RequirePermission } from '../../../shared/decorators/require-permission.decorator';
import { PERMISSION_KEYS } from '../../identity/domain/constants/permissions.constants';
import { GetCustomerUseCase } from '../application/use-cases/get-customer.use-case';
import { ListCustomerOrdersUseCase } from '../application/use-cases/list-customer-orders.use-case';
import { CustomerResponseDto } from '../application/dto/customer-response.dto';
import { OrderResponseDto } from '../../orders/application/dto/order-response.dto';

/**
 * Staff support lookup — docs/product/02-CUSTOMERS.md: Manager/Sales/
 * Customer Support may view a customer's profile and order history to
 * help with a phone inquiry. Guarded, reusing `CUSTOMERS_VIEW` (seeded
 * Epic 2, first used here).
 *
 * The same staff (who answer customers on WhatsApp) can find an account by
 * email or phone and create a one-time password reset link for it, which
 * the admin sends to the account's own number. Each link is logged with
 * who created it.
 */
@ApiTags('Customers — Staff Lookup')
@ApiBearerAuth('access-token')
@RequirePermission(PERMISSION_KEYS.CUSTOMERS_VIEW)
@Controller('customers')
export class StaffCustomerController {
  constructor(
    private readonly getCustomer: GetCustomerUseCase,
    private readonly listCustomerOrders: ListCustomerOrdersUseCase,
    private readonly searchCustomers: SearchCustomersUseCase,
    private readonly createPasswordResetLink: CreatePasswordResetLinkUseCase,
    private readonly securityEvents: SecurityEventLogger,
  ) {}

  @Get()
  @ApiOkResponse({ type: CustomerResponseDto, isArray: true })
  async search(
    @Query() query: SearchCustomersQueryDto,
  ): Promise<CustomerResponseDto[]> {
    const customers = await this.searchCustomers.execute({
      query: query.search,
    });
    return customers.map((customer) =>
      CustomerResponseDto.fromDomain(customer),
    );
  }

  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @Post(':id/password-reset-link')
  @ApiCreatedResponse({ type: PasswordResetLinkResponseDto })
  async createResetLink(
    @Param('id') id: string,
    @CurrentActor() actor: ActorRef,
    @Req() request: Request,
  ): Promise<PasswordResetLinkResponseDto> {
    const result = await this.createPasswordResetLink.execute({
      customerId: id,
      createdById: actor.actorId ?? 'unknown',
    });
    this.securityEvents.record('password.reset_link_created', {
      actorType: 'CUSTOMER',
      userId: id,
      createdBy: actor.actorId,
      ipAddress: request.ip ?? null,
    });
    return PasswordResetLinkResponseDto.create(result);
  }

  @Get(':id')
  @ApiOkResponse({ type: CustomerResponseDto })
  async get(@Param('id') id: string): Promise<CustomerResponseDto> {
    const customer = await this.getCustomer.execute({ customerId: id });
    return CustomerResponseDto.fromDomain(customer);
  }

  @Get(':id/orders')
  @ApiOkResponse({ type: OrderResponseDto, isArray: true })
  async listOrders(@Param('id') id: string): Promise<OrderResponseDto[]> {
    const orders = await this.listCustomerOrders.execute({ customerId: id });
    return orders.map((order) => OrderResponseDto.fromDomain(order));
  }
}
