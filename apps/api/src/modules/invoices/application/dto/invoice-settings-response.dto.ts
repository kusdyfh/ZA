import { ApiProperty } from '@nestjs/swagger';
import {
  INVOICE_FONT_SCALES,
  INVOICE_LANGUAGES,
  INVOICE_PAPER_SIZES,
  type InvoiceFontScale,
  type InvoiceLanguage,
  type InvoicePaperSize,
  type InvoiceSettings,
} from '../../domain/invoice-settings';
import type { InvoiceSettingsResult } from '../use-cases/get-invoice-settings.use-case';

export class InvoiceSettingsResponseDto implements InvoiceSettings {
  @ApiProperty() storeName!: string;
  @ApiProperty() logoUrl!: string;
  @ApiProperty() phone!: string;
  @ApiProperty() address!: string;
  @ApiProperty() email!: string;
  @ApiProperty() website!: string;
  @ApiProperty() extraInfo!: string;
  @ApiProperty({ enum: INVOICE_LANGUAGES }) language!: InvoiceLanguage;
  @ApiProperty({ enum: INVOICE_PAPER_SIZES }) paperSize!: InvoicePaperSize;
  @ApiProperty({ enum: INVOICE_FONT_SCALES }) fontScale!: InvoiceFontScale;
  @ApiProperty() accentColor!: string;
  @ApiProperty() title!: string;
  @ApiProperty() headerNote!: string;
  @ApiProperty() footerNote!: string;
  @ApiProperty() policyText!: string;
  @ApiProperty() storeCopyEnabled!: boolean;
  @ApiProperty() storeCopyLabel!: string;
  @ApiProperty() storeCopyNote!: string;
  @ApiProperty() customerCopyEnabled!: boolean;
  @ApiProperty() customerCopyLabel!: string;
  @ApiProperty() customerCopyNote!: string;
  @ApiProperty() showSku!: boolean;
  @ApiProperty() showCustomerEmail!: boolean;
  @ApiProperty() showPaymentStatus!: boolean;
  @ApiProperty() showOrderNotes!: boolean;
  @ApiProperty() showCollectBox!: boolean;
  @ApiProperty() showSignatures!: boolean;

  @ApiProperty({
    nullable: true,
    description: 'Null while the defaults are in use (never saved).',
  })
  updatedAt!: string | null;

  static fromResult(
    this: void,
    result: InvoiceSettingsResult,
  ): InvoiceSettingsResponseDto {
    return Object.assign(new InvoiceSettingsResponseDto(), result.settings, {
      updatedAt: result.updatedAt ? result.updatedAt.toISOString() : null,
    });
  }
}
