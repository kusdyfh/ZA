import type { CustomerDirectoryEntry } from '../../domain/repositories/customer-directory.repository';

/** One row of the staff's customer list. Never carries the password hash or the cart token. */
export class CustomerListItemResponseDto {
  id!: string;
  firstName!: string;
  lastName!: string;
  email!: string;
  phone!: string | null;
  marketingOptIn!: boolean;
  orderCount!: number;
  createdAt!: Date;

  static fromEntry(entry: CustomerDirectoryEntry): CustomerListItemResponseDto {
    const dto = new CustomerListItemResponseDto();
    dto.id = entry.id;
    dto.firstName = entry.firstName;
    dto.lastName = entry.lastName;
    dto.email = entry.email;
    dto.phone = entry.phone;
    dto.marketingOptIn = entry.marketingOptIn;
    dto.orderCount = entry.orderCount;
    dto.createdAt = entry.createdAt;
    return dto;
  }
}
