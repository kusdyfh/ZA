import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { Public } from '../../../shared/decorators/public.decorator';
import { GetStoreFontsUseCase } from '../application/use-cases/get-store-fonts.use-case';
import { PublicStoreFontsResponseDto } from '../application/dto/store-fonts-response.dto';

/** Public storefront read — the Arabic font of each role, with the defaults filled in. */
@ApiTags('Storefront — CMS')
@Public()
@Controller('storefront/cms/store-fonts')
export class StorefrontStoreFontsController {
  constructor(private readonly getFonts: GetStoreFontsUseCase) {}

  @Get()
  @ApiOkResponse({ type: PublicStoreFontsResponseDto })
  async get(): Promise<PublicStoreFontsResponseDto> {
    return PublicStoreFontsResponseDto.fromResult(
      await this.getFonts.execute(),
    );
  }
}
