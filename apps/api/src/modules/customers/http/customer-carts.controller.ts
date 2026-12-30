import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import type { PaginatedResult } from '../../../shared/pagination/paginate';
import { RequirePermission } from '../../../shared/decorators/require-permission.decorator';
import { PERMISSION_KEYS } from '../../identity/domain/constants/permissions.constants';
import {
  CustomerCartCountsResponseDto,
  CustomerCartResponseDto,
  ListCustomerCartsQueryDto,
} from '../application/dto/customer-cart.dto';
import { ListCustomerCartsUseCase } from '../application/use-cases/list-customer-carts.use-case';

/** What people have put in their carts and not ordered, for the staff who may see customers. */
@ApiTags('Customers — Carts')
@ApiBearerAuth('access-token')
@RequirePermission(PERMISSION_KEYS.CUSTOMERS_VIEW)
@Controller('customer-carts')
export class CustomerCartsController {
  constructor(private readonly customerCarts: ListCustomerCartsUseCase) {}

  @Get()
  @ApiOkResponse({ type: CustomerCartResponseDto, isArray: true })
  async list(
    @Query() query: ListCustomerCartsQueryDto,
  ): Promise<PaginatedResult<CustomerCartResponseDto>> {
    const { owner = 'customers', search, page = 1, limit = 20 } = query;
    const { carts, total } = await this.customerCarts.execute({
      owner,
      search,
      page,
      limit,
    });
    return {
      data: carts.map((cart) => CustomerCartResponseDto.from(cart)),
      meta: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  @Get('counts')
  @ApiOkResponse({ type: CustomerCartCountsResponseDto })
  counts(): Promise<CustomerCartCountsResponseDto> {
    return this.customerCarts.counts();
  }
}
