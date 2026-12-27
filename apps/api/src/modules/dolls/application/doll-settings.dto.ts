import { ApiProperty } from '@nestjs/swagger';
import { IsObject } from 'class-validator';
import { DEFAULT_DOLL_SETTINGS, type DollSettings } from '@za/shared';
import type { DollSettingsResult } from './doll-settings.service';

const SETTINGS_SCHEMA = {
  type: 'object',
  additionalProperties: true,
  description:
    'cabinetEnabled (the homepage), twinEnabled (the offer on a scrub’s page), discount: { enabled, kind: amount | percent | price, value }, the texts, and dolls: the words of a doll’s own, by her variant’s id.',
} as const;

/** All of the settings, sent on each save (see @za/shared's dolls.ts for the fields and limits). */
export class UpdateDollSettingsDto {
  @ApiProperty({ ...SETTINGS_SCHEMA, example: DEFAULT_DOLL_SETTINGS })
  @IsObject()
  settings!: Record<string, unknown>;
}

/** What the storefront reads. */
export class PublicDollSettingsDto {
  @ApiProperty(SETTINGS_SCHEMA)
  settings!: DollSettings;

  static from({ settings }: DollSettingsResult): PublicDollSettingsDto {
    return Object.assign(new PublicDollSettingsDto(), { settings });
  }
}

/** What the admin's Dolls page reads: the settings and when they were last saved. */
export class DollSettingsDto {
  @ApiProperty(SETTINGS_SCHEMA)
  settings!: DollSettings;

  @ApiProperty({
    nullable: true,
    description: 'Null while the defaults are in use (never saved).',
  })
  updatedAt!: string | null;

  static from({ settings, updatedAt }: DollSettingsResult): DollSettingsDto {
    return Object.assign(new DollSettingsDto(), {
      settings,
      updatedAt: updatedAt ? updatedAt.toISOString() : null,
    });
  }
}
