import { Inject, Injectable } from '@nestjs/common';
import { StoreContext } from '../../../../infrastructure/store/store-context.service';
import { DollDiscountService } from '../../../dolls/application/doll-discount.service';
import {
  CUSTOMER_CART_REPOSITORY,
  type CartOwner,
  type CustomerCart,
  type CustomerCartCounts,
  type CustomerCartRepository,
} from '../../domain/repositories/customer-cart.repository';
import { readCustomerSearch } from '../../domain/services/customer-directory-query';

export interface ListCustomerCartsInput {
  owner: CartOwner;
  /** A name, an email or a phone number; visitors have none, so it is not used for them. */
  search?: string;
  page: number;
  limit: number;
}

export interface PricedCustomerCart extends CustomerCart {
  discountTotal: number;
  /** What the pieces cost now, before delivery: the cart page's own total. */
  total: number;
}

const round = (amount: number) => Math.round(amount * 100) / 100;

/**
 * The carts that still hold something, for the staff who remind customers
 * about them. An order empties its cart, so none of these was ordered.
 */
@Injectable()
export class ListCustomerCartsUseCase {
  constructor(
    @Inject(CUSTOMER_CART_REPOSITORY)
    private readonly carts: CustomerCartRepository,
    private readonly storeContext: StoreContext,
    private readonly dollDiscount: DollDiscountService,
  ) {}

  async execute(
    input: ListCustomerCartsInput,
  ): Promise<{ carts: PricedCustomerCart[]; total: number }> {
    const { carts, total } = await this.carts.list({
      storeId: await this.storeContext.getCurrentStoreId(),
      owner: input.owner,
      filter:
        input.owner === 'customers' ? readCustomerSearch(input.search) : null,
      skip: (input.page - 1) * input.limit,
      take: input.limit,
    });
    const priced = await Promise.all(
      carts.map(async (cart) => {
        const discount = await this.dollDiscount.on(
          cart.items.map((item) => ({
            product: item,
            unitPrice: item.unitPrice,
            quantity: item.quantity,
          })),
        );
        const subtotal = cart.items.reduce(
          (sum, item) => sum + round(item.unitPrice * item.quantity),
          0,
        );
        return {
          ...cart,
          discountTotal: discount.total,
          total: round(subtotal - discount.total),
        };
      }),
    );
    return { carts: priced, total };
  }

  async counts(): Promise<CustomerCartCounts> {
    return this.carts.counts(await this.storeContext.getCurrentStoreId());
  }
}
