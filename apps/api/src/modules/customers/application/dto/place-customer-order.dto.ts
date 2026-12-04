import { OmitType } from '@nestjs/swagger';
import { IsBoolean, IsOptional, IsString } from 'class-validator';
import { PlaceOrderDto } from '../../../checkout/application/dto/place-order.dto';

/**
 * Checkout from a customer account (the only way to order). The same order
 * details as checkout's PlaceOrderDto, without a cart token — the order is
 * always placed from the signed-in customer's own cart.
 */
export class PlaceCustomerOrderDto extends OmitType(PlaceOrderDto, ['guestToken'] as const) {
  /** The saved address the checkout form started from; it is updated with what was entered. */
  @IsString()
  @IsOptional()
  addressId?: string;

  /** Make this order's contact phone the account phone too. Off unless the customer chooses it. */
  @IsBoolean()
  @IsOptional()
  savePhoneToAccount?: boolean;
}
