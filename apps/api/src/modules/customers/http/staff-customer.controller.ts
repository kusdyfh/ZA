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
import { ListCustomersUseCase } from '../application/use-cases/list-customers.use-case';
import { CustomerListItemResponseDto } from '../application/dto/customer-list-item-response.dto';
import { ListQueryDto } from '../../../shared/pagination/list-query.dto';
import type { PaginatedResult } from '../../../shared/pagination/paginate';
import { PasswordResetLinkResponseDto } from '../application/dto/password-reset-link-response.dto';
import { RequirePermission } from '../../../shared/decorators/require-permission.decorator';
import { PERMISSION_KEYS } from '../../identity/domain/constants/permissions.constants';
import { GetCustomerUseCase } from '../application/use-cases/get-customer.use-case';
import { ListCustomerOrdersUseCase } from '../application/use-cases/list-customer-orders.use-case';
import { CustomerResponseDto } from '../application/dto/customer-response.dto';
import { OrderResponseDto } from '../../orders/application/dto/order-response.dto';

/**
 * Staff support — docs/product/02-CUSTOMERS.md: Manager/Sales/Customer
 * Support see every account that signed up on the store (newest first,
 * searchable by name, email or phone), and each one's profile and order
 * history. Guarded, reusing `CUSTOMERS_VIEW` (seeded Epic 2).
 *
 * The same staff (who answer customers on WhatsApp) can create a one-time
 * password reset link for an account, which the admin sends to the
 * account's own number. Each link is logged with who created it.
 */
@ApiTags('Customers — Staff Lookup')
@ApiBearerAuth('access-token')
@RequirePermission(PERMISSION_KEYS.CUSTOMERS_VIEW)
@Controller('customers')
export class StaffCustomerController {
  constructor(
    private readonly getCustomer: GetCustomerUseCase,
    private readonly listCustomerOrders: ListCustomerOrdersUseCase,
    private readonly listCustomers: ListCustomersUseCase,
    private readonly createPasswordResetLink: CreatePasswordResetLinkUseCase,
    private readonly securityEvents: SecurityEventLogger,
  ) {}

  @Get()
  @ApiOkResponse({ type: CustomerListItemResponseDto, isArray: true })
  async list(
    @Query() query: ListQueryDto,
  ): Promise<PaginatedResult<CustomerListItemResponseDto>> {
    const result = await this.listCustomers.execute({
      search: query.search,
      sort: query.sort,
      page: query.page ?? 1,
      limit: query.limit ?? 20,
    });
    return {
      data: result.entries.map((entry) =>
        CustomerListItemResponseDto.fromEntry(entry),
      ),
      meta: {
        page: result.page,
        limit: result.limit,
        total: result.total,
        totalPages: Math.max(1, Math.ceil(result.total / result.limit)),
      },
    };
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
