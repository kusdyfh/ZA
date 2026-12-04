import { Body, Controller, Logger, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiCreatedResponse, ApiTags } from '@nestjs/swagger';
import type { ActorRef } from '@za/types';
import { Public } from '../../../shared/decorators/public.decorator';
import { CurrentActor } from '../../../shared/decorators/current-actor.decorator';
import { CustomerAuthGuard } from '../../../shared/guards/customer-auth.guard';
import { requireCustomerId } from './require-customer-id';
import { GetCustomerUseCase } from '../application/use-cases/get-customer.use-case';
import { RememberCheckoutDetailsUseCase } from '../application/use-cases/remember-checkout-details.use-case';
import { PlaceCustomerOrderDto } from '../application/dto/place-customer-order.dto';
import { PlaceOrderUseCase } from '../../checkout/application/use-cases/place-order.use-case';
import { OrderResponseDto } from '../../orders/application/dto/order-response.dto';
import type { PaymentMethodValue } from '../../orders/domain/constants/payment-method.constants';

/**
 * Placing an order — docs/product/08-CHECKOUT.md. Customers only: a guest can
 * browse and fill a cart, then signs in (their cart is merged into their
 * account's, ADR 0018 §3) to order. The order is placed from the customer's
 * own cart and linked to the account; afterwards the delivery address is
 * saved as the account's default address and, if the customer chose it, the
 * order's phone becomes the account phone. The order keeps its own copy of
 * both regardless.
 */
@ApiTags('Customers — Checkout')
@Public()
@UseGuards(CustomerAuthGuard)
@ApiBearerAuth('customer-access-token')
@Controller('customers/me')
export class CustomerCheckoutController {
  private readonly logger = new Logger(CustomerCheckoutController.name);

  constructor(
    private readonly getCustomer: GetCustomerUseCase,
    private readonly placeOrder: PlaceOrderUseCase,
    private readonly rememberCheckoutDetails: RememberCheckoutDetailsUseCase,
  ) {}

  @Post('orders')
  @ApiCreatedResponse({ type: OrderResponseDto })
  async place(@Body() dto: PlaceCustomerOrderDto, @CurrentActor() actor: ActorRef): Promise<OrderResponseDto> {
    const customerId = requireCustomerId(actor);
    const customer = await this.getCustomer.execute({ customerId });
    const { addressId, savePhoneToAccount, ...details } = dto;

    const order = await this.placeOrder.execute({
      ...details,
      customerId,
      guestToken: customer.cartToken,
      paymentMethod: details.paymentMethod as PaymentMethodValue,
    });

    // The order is placed; saving the details for next time must not undo or hide that.
    try {
      await this.rememberCheckoutDetails.execute({
        customerId,
        addressId: addressId ?? null,
        address: {
          fullName: order.shippingFullName,
          phone: order.shippingPhone,
          line1: order.shippingLine1,
          line2: order.shippingLine2,
          city: order.shippingCity,
          governorate: order.shippingGovernorate,
          country: order.shippingCountry,
        },
        accountPhone: savePhoneToAccount ? order.customerPhoneSnapshot : null,
      });
    } catch (error) {
      this.logger.warn({ err: error, orderId: order.id }, 'Order placed, but its details could not be saved to the account');
    }

    return OrderResponseDto.fromDomain(order);
  }
}
