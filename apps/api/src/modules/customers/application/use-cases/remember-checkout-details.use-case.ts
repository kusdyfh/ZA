import { Inject, Injectable } from '@nestjs/common';
import { CUSTOMER_REPOSITORY, type CustomerRepository } from '../../domain/repositories/customer.repository';
import {
  CUSTOMER_ADDRESS_REPOSITORY,
  type CustomerAddressRepository,
} from '../../domain/repositories/customer-address.repository';
import type { CustomerAddress } from '../../domain/entities/customer-address.entity';
import { CustomerPolicy } from '../../domain/policies/customer-policy';
import { CustomerNotFoundError } from '../../domain/errors/customer.errors';

export interface CheckoutAddress {
  fullName: string;
  phone: string;
  line1: string;
  line2?: string | null;
  city: string;
  governorate: string;
  country: string;
}

export interface RememberCheckoutDetailsInput {
  customerId: string;
  /** The saved address the checkout started from, if any; it is updated with what was entered. */
  addressId?: string | null;
  address: CheckoutAddress;
  /** Set only when the customer chose to make the order's phone their account phone. */
  accountPhone?: string | null;
}

export interface RememberCheckoutDetailsResult {
  address: CustomerAddress;
  phoneUpdated: boolean;
}

const sameText = (a: string | null | undefined, b: string | null | undefined) =>
  (a ?? '').trim().toLowerCase() === (b ?? '').trim().toLowerCase();

function isSameAddress(saved: CustomerAddress, entered: CheckoutAddress): boolean {
  return (
    sameText(saved.fullName, entered.fullName) &&
    sameText(saved.phone, entered.phone) &&
    sameText(saved.line1, entered.line1) &&
    sameText(saved.line2, entered.line2) &&
    sameText(saved.city, entered.city) &&
    sameText(saved.governorate, entered.governorate) &&
    sameText(saved.country, entered.country)
  );
}

/**
 * After an order is placed, keeps the account ready for the next one: the
 * delivery address entered at checkout becomes the customer's default saved
 * address (updating the saved address the checkout started from, reusing an
 * identical one, or adding a new one), and — only if the customer asked —
 * the order's phone becomes the account phone.
 *
 * Orders keep their own copy of the address and phone (snapshots on the
 * Order row), so later changes here never alter a past order.
 */
@Injectable()
export class RememberCheckoutDetailsUseCase {
  constructor(
    @Inject(CUSTOMER_REPOSITORY) private readonly customers: CustomerRepository,
    @Inject(CUSTOMER_ADDRESS_REPOSITORY) private readonly addresses: CustomerAddressRepository,
  ) {}

  async execute(input: RememberCheckoutDetailsInput): Promise<RememberCheckoutDetailsResult> {
    const customer = await this.customers.findById(input.customerId);
    if (!customer) {
      throw new CustomerNotFoundError(input.customerId);
    }
    CustomerPolicy.assertValidAddress(input.address);
    const fields = { ...input.address, line2: input.address.line2?.trim() || null, isDefault: true };

    const saved = await this.addresses.listByCustomerId(customer.id);
    const startedFrom = input.addressId ? saved.find((address) => address.id === input.addressId) : undefined;
    const identical = saved.find((address) => isSameAddress(address, input.address));

    let address: CustomerAddress;
    if (startedFrom) {
      address = await this.addresses.update(startedFrom.id, fields);
    } else if (identical) {
      address = identical.isDefault ? identical : await this.addresses.update(identical.id, fields);
    } else {
      address = await this.addresses.create({ customerId: customer.id, ...fields });
    }

    let phoneUpdated = false;
    const phone = CustomerPolicy.normalizePhone(input.accountPhone);
    if (phone && phone !== customer.phone) {
      customer.updateProfile({
        firstName: customer.firstName,
        lastName: customer.lastName,
        phone,
        marketingOptIn: customer.marketingOptIn,
      });
      await this.customers.save(customer);
      phoneUpdated = true;
    }

    return { address, phoneUpdated };
  }
}
