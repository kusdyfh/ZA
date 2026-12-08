import { Body, Controller, Get, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { RequirePermission } from '../../../shared/decorators/require-permission.decorator';
import { PERMISSION_KEYS } from '../../identity/domain/constants/permissions.constants';
import { GetInvoiceSettingsUseCase } from '../application/use-cases/get-invoice-settings.use-case';
import { UpdateInvoiceSettingsUseCase } from '../application/use-cases/update-invoice-settings.use-case';
import { UpdateInvoiceSettingsDto } from '../application/dto/update-invoice-settings.dto';
import { InvoiceSettingsResponseDto } from '../application/dto/invoice-settings-response.dto';

/**
 * The printed invoice's design. Anyone who can see orders can read it
 * (they print invoices); changing it is `SETTINGS_MANAGE`, the same
 * store-wide settings permission as shipping and notification preferences.
 */
@ApiTags('Invoices')
@ApiBearerAuth('access-token')
@Controller('invoice-settings')
export class InvoiceSettingsController {
  constructor(
    private readonly getSettings: GetInvoiceSettingsUseCase,
    private readonly updateSettings: UpdateInvoiceSettingsUseCase,
  ) {}

  @Get()
  @RequirePermission(PERMISSION_KEYS.ORDERS_VIEW)
  @ApiOkResponse({ type: InvoiceSettingsResponseDto })
  async get(): Promise<InvoiceSettingsResponseDto> {
    return InvoiceSettingsResponseDto.fromResult(
      await this.getSettings.execute(),
    );
  }

  @Put()
  @RequirePermission(PERMISSION_KEYS.SETTINGS_MANAGE)
  @ApiOkResponse({ type: InvoiceSettingsResponseDto })
  async update(
    @Body() dto: UpdateInvoiceSettingsDto,
  ): Promise<InvoiceSettingsResponseDto> {
    return InvoiceSettingsResponseDto.fromResult(
      await this.updateSettings.execute(dto),
    );
  }
}
