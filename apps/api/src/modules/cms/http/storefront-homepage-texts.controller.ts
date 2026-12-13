import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { Public } from '../../../shared/decorators/public.decorator';
import { GetHomepageTextsUseCase } from '../application/use-cases/get-homepage-texts.use-case';
import { PublicHomepageTextsResponseDto } from '../application/dto/homepage-texts-response.dto';

/** Public storefront read — the homepage's section texts, with the defaults filled in. */
@ApiTags('Storefront — CMS')
@Public()
@Controller('storefront/cms/homepage-texts')
export class StorefrontHomepageTextsController {
  constructor(private readonly getTexts: GetHomepageTextsUseCase) {}

  @Get()
  @ApiOkResponse({ type: PublicHomepageTextsResponseDto })
  async get(): Promise<PublicHomepageTextsResponseDto> {
    return PublicHomepageTextsResponseDto.fromResult(
      await this.getTexts.execute(),
    );
  }
}
