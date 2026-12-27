import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { Public } from '../../../shared/decorators/public.decorator';
import { PublicDollSettingsDto } from '../application/doll-settings.dto';
import { DollSettingsService } from '../application/doll-settings.service';

/** Public storefront read: the words around the dolls and their discount. */
@ApiTags('Storefront — Dolls')
@Public()
@Controller('storefront/dolls/settings')
export class StorefrontDollSettingsController {
  constructor(private readonly dollSettings: DollSettingsService) {}

  @Get()
  @ApiOkResponse({ type: PublicDollSettingsDto })
  async get(): Promise<PublicDollSettingsDto> {
    return PublicDollSettingsDto.from(await this.dollSettings.get());
  }
}
