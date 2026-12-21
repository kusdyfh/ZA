import { ApiProperty } from '@nestjs/swagger';
import { IsObject } from 'class-validator';
import { SOCIAL_PLATFORMS } from '@za/shared';

/** Every contact field, sent on each save (see @za/shared's store-contact.ts). */
export class UpdateStoreContactDto {
  @ApiProperty({
    type: 'object',
    additionalProperties: true,
    example: {
      email: 'support@example.com',
      phone: '0770 123 4567',
      whatsapp: '+964 770 123 4567',
      address: 'Baghdad, Iraq',
      socials: [{ platform: 'instagram', url: '@za_store0' }],
    },
    description: `email, phone, whatsapp, address and socials: [{ platform, url }] with platform one of ${SOCIAL_PLATFORMS.join(', ')} (each at most once). Any field may be empty: the storefront then shows nothing for it. Phone numbers are stored in international form; a link may be the profile's link or its username.`,
  })
  @IsObject()
  contact!: Record<string, unknown>;
}
