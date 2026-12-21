import { ApiProperty } from '@nestjs/swagger';
import type { StoreContact } from '@za/shared';
import type { StoreContactResult } from '../use-cases/get-store-contact.use-case';

const CONTACT_SCHEMA = {
  type: 'object',
  additionalProperties: true,
  description:
    'email, phone and whatsapp (international form), address and socials: [{ platform, url }]. An empty field is not shown anywhere.',
} as const;

/** What the storefront reads: the contacts only. */
export class PublicStoreContactResponseDto {
  @ApiProperty(CONTACT_SCHEMA)
  contact!: StoreContact;

  static fromResult(
    this: void,
    result: StoreContactResult,
  ): PublicStoreContactResponseDto {
    return Object.assign(new PublicStoreContactResponseDto(), {
      contact: result.contact,
    });
  }
}

/** What the admin's Contact & social page reads: the contacts and when they were last saved. */
export class StoreContactResponseDto {
  @ApiProperty(CONTACT_SCHEMA)
  contact!: StoreContact;

  @ApiProperty({
    nullable: true,
    description: 'Null while the defaults are in use (never saved).',
  })
  updatedAt!: string | null;

  static fromResult(
    this: void,
    result: StoreContactResult,
  ): StoreContactResponseDto {
    return Object.assign(new StoreContactResponseDto(), {
      contact: result.contact,
      updatedAt: result.updatedAt ? result.updatedAt.toISOString() : null,
    });
  }
}
