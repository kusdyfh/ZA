import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { Public } from '../../../shared/decorators/public.decorator';
import { GetBrandStoryUseCase } from '../application/use-cases/get-brand-story.use-case';
import { PublicBrandStoryResponseDto } from '../application/dto/brand-story-response.dto';

/** Public storefront read — the brand story the homepage book tells. */
@ApiTags('Storefront — CMS')
@Public()
@Controller('storefront/cms/brand-story')
export class StorefrontBrandStoryController {
  constructor(private readonly getStory: GetBrandStoryUseCase) {}

  @Get()
  @ApiOkResponse({ type: PublicBrandStoryResponseDto })
  async get(): Promise<PublicBrandStoryResponseDto> {
    return PublicBrandStoryResponseDto.fromResult(
      await this.getStory.execute(),
    );
  }
}
