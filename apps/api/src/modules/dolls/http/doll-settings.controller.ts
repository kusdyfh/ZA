import { Body, Controller, Get, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { RequirePermission } from '../../../shared/decorators/require-permission.decorator';
import { PERMISSION_KEYS } from '../../identity/domain/constants/permissions.constants';
import {
  DollSettingsDto,
  UpdateDollSettingsDto,
} from '../application/doll-settings.dto';
import { DollSettingsService } from '../application/doll-settings.service';

/**
 * The admin's Dolls page. `PRODUCTS_MANAGE`, unlike the homepage's other
 * texts: it also sets what a doll costs, like her product's own page.
 */
@ApiTags('Dolls')
@ApiBearerAuth('access-token')
@RequirePermission(PERMISSION_KEYS.PRODUCTS_MANAGE)
@Controller('dolls/settings')
export class DollSettingsController {
  constructor(private readonly dollSettings: DollSettingsService) {}

  @Get()
  @ApiOkResponse({ type: DollSettingsDto })
  async get(): Promise<DollSettingsDto> {
    return DollSettingsDto.from(await this.dollSettings.get());
  }

  @Put()
  @ApiOkResponse({ type: DollSettingsDto })
  async update(@Body() dto: UpdateDollSettingsDto): Promise<DollSettingsDto> {
    return DollSettingsDto.from(await this.dollSettings.update(dto.settings));
  }
}
