import {
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import {
  GREETING_CARD_MESSAGE_LIMIT,
  IRAQ_GOVERNORATE_NAMES,
} from '@za/shared';
import { PAYMENT_METHOD } from '../../../orders/domain/constants/payment-method.constants';

export class PlaceOrderDto {
  @IsString()
  @IsNotEmpty()
  @IsUUID()
  guestToken!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  customerName!: string;

  /** Optional at checkout (product decision) — phone is required instead. */
  @IsEmail()
  @IsOptional()
  @MaxLength(254)
  customerEmail?: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(32)
  customerPhone!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  shippingFullName!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(32)
  shippingPhone!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  shippingLine1!: string;

  @IsString()
  @IsOptional()
  @MaxLength(200)
  shippingLine2?: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  shippingCity!: string;

  /** Delivery is Iraq-only (product decision) — a closed list, not free text. */
  @IsIn(IRAQ_GOVERNORATE_NAMES)
  shippingGovernorate!: string;

  @IsIn(['Iraq'])
  shippingCountry!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  shippingMethodId!: string;

  @IsIn(Object.values(PAYMENT_METHOD))
  paymentMethod!: string;

  /** Her own words for the greeting card in the box; left out, it says what the store wrote. */
  @IsString()
  @IsOptional()
  @MaxLength(GREETING_CARD_MESSAGE_LIMIT)
  greetingCardMessage?: string;
}
