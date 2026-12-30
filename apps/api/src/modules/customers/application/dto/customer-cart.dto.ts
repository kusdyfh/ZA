import { IsIn, IsOptional } from 'class-validator';
import { ListQueryDto } from '../../../../shared/pagination/list-query.dto';
import {
  CART_OWNERS,
  type CartOwner,
} from '../../domain/repositories/customer-cart.repository';
import type { PricedCustomerCart } from '../use-cases/list-customer-carts.use-case';

export class ListCustomerCartsQueryDto extends ListQueryDto {
  @IsOptional()
  @IsIn(CART_OWNERS)
  owner?: CartOwner = 'customers';
}

export class CustomerCartCountsResponseDto {
  customers!: number;
  guests!: number;
}

export class CartCustomerResponseDto {
  id!: string;
  firstName!: string;
  lastName!: string;
  email!: string;
  phone!: string | null;
  marketingOptIn!: boolean;
}

export class CustomerCartItemResponseDto {
  variantId!: string;
  productId!: string;
  productName!: string;
  colorName!: string | null;
  colorHex!: string | null;
  sizeLabel!: string | null;
  photoUrl!: string | null;
  quantity!: number;
  unitPrice!: number;
}

/** A cart for staff to read. Never carries its token, which opens it. */
export class CustomerCartResponseDto {
  id!: string;
  customer!: CartCustomerResponseDto | null;
  items!: CustomerCartItemResponseDto[];
  discountTotal!: number;
  total!: number;
  currencyCode!: string;
  lastActivityAt!: Date;

  static from(cart: PricedCustomerCart): CustomerCartResponseDto {
    const dto = new CustomerCartResponseDto();
    dto.id = cart.id;
    dto.customer = cart.customer;
    dto.items = cart.items.map((item) => ({
      variantId: item.variantId,
      productId: item.productId,
      productName: item.productName,
      colorName: item.colorName,
      colorHex: item.colorHex,
      sizeLabel: item.sizeLabel,
      photoUrl: item.photoUrl,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
    }));
    dto.discountTotal = cart.discountTotal;
    dto.total = cart.total;
    dto.currencyCode = cart.items[0]?.currencyCode ?? 'IQD';
    dto.lastActivityAt = cart.lastActivityAt;
    return dto;
  }
}
