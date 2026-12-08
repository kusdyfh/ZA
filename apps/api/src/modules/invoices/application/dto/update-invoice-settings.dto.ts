import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsIn, IsString, Matches, MaxLength } from 'class-validator';
import {
  HEX_COLOR_PATTERN,
  INVOICE_FONT_SCALES,
  INVOICE_LANGUAGES,
  INVOICE_PAPER_SIZES,
  INVOICE_TEXT_LIMITS,
  LOGO_URL_PATTERN,
  type InvoiceFontScale,
  type InvoiceLanguage,
  type InvoicePaperSize,
  type InvoiceSettings,
} from '../../domain/invoice-settings';

const SHORT = INVOICE_TEXT_LIMITS.short;
const LONG = INVOICE_TEXT_LIMITS.long;

/** The whole invoice design — every field is sent on each save. */
export class UpdateInvoiceSettingsDto implements InvoiceSettings {
  @ApiProperty({ maxLength: SHORT })
  @IsString()
  @MaxLength(SHORT)
  storeName!: string;

  @ApiProperty({
    maxLength: INVOICE_TEXT_LIMITS.url,
    description: 'Empty for no logo.',
  })
  @IsString()
  @MaxLength(INVOICE_TEXT_LIMITS.url)
  @Matches(LOGO_URL_PATTERN, {
    message: 'logoUrl must be empty, an http(s) address, or a path',
  })
  logoUrl!: string;

  @ApiProperty({ maxLength: SHORT })
  @IsString()
  @MaxLength(SHORT)
  phone!: string;
  @ApiProperty({ maxLength: LONG })
  @IsString()
  @MaxLength(LONG)
  address!: string;
  @ApiProperty({ maxLength: SHORT })
  @IsString()
  @MaxLength(SHORT)
  email!: string;
  @ApiProperty({ maxLength: SHORT })
  @IsString()
  @MaxLength(SHORT)
  website!: string;
  @ApiProperty({ maxLength: SHORT })
  @IsString()
  @MaxLength(SHORT)
  extraInfo!: string;

  @ApiProperty({ enum: INVOICE_LANGUAGES })
  @IsIn(INVOICE_LANGUAGES)
  language!: InvoiceLanguage;
  @ApiProperty({ enum: INVOICE_PAPER_SIZES })
  @IsIn(INVOICE_PAPER_SIZES)
  paperSize!: InvoicePaperSize;
  @ApiProperty({ enum: INVOICE_FONT_SCALES })
  @IsIn(INVOICE_FONT_SCALES)
  fontScale!: InvoiceFontScale;

  @ApiProperty({ example: '#E8567F' })
  @IsString()
  @Matches(HEX_COLOR_PATTERN, {
    message: 'accentColor must be a #RRGGBB color',
  })
  accentColor!: string;

  @ApiProperty({ maxLength: SHORT })
  @IsString()
  @MaxLength(SHORT)
  title!: string;
  @ApiProperty({ maxLength: LONG })
  @IsString()
  @MaxLength(LONG)
  headerNote!: string;
  @ApiProperty({ maxLength: LONG })
  @IsString()
  @MaxLength(LONG)
  footerNote!: string;
  @ApiProperty({ maxLength: LONG })
  @IsString()
  @MaxLength(LONG)
  policyText!: string;

  @ApiProperty() @IsBoolean() storeCopyEnabled!: boolean;
  @ApiProperty({ maxLength: SHORT })
  @IsString()
  @MaxLength(SHORT)
  storeCopyLabel!: string;
  @ApiProperty({ maxLength: LONG })
  @IsString()
  @MaxLength(LONG)
  storeCopyNote!: string;
  @ApiProperty() @IsBoolean() customerCopyEnabled!: boolean;
  @ApiProperty({ maxLength: SHORT })
  @IsString()
  @MaxLength(SHORT)
  customerCopyLabel!: string;
  @ApiProperty({ maxLength: LONG })
  @IsString()
  @MaxLength(LONG)
  customerCopyNote!: string;

  @ApiProperty() @IsBoolean() showSku!: boolean;
  @ApiProperty() @IsBoolean() showCustomerEmail!: boolean;
  @ApiProperty() @IsBoolean() showPaymentStatus!: boolean;
  @ApiProperty() @IsBoolean() showOrderNotes!: boolean;
  @ApiProperty() @IsBoolean() showCollectBox!: boolean;
  @ApiProperty() @IsBoolean() showSignatures!: boolean;
}
