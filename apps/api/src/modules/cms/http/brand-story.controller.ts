import { Body, Controller, Get, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { RequirePermission } from '../../../shared/decorators/require-permission.decorator';
import { PERMISSION_KEYS } from '../../identity/domain/constants/permissions.constants';
import { GetBrandStoryUseCase } from '../application/use-cases/get-brand-story.use-case';
import { UpdateBrandStoryUseCase } from '../application/use-cases/update-brand-story.use-case';
import { UpdateBrandStoryDto } from '../application/dto/update-brand-story.dto';
import { BrandStoryResponseDto } from '../application/dto/brand-story-response.dto';

/** The admin's Brand story page — `CONTENT_MANAGE`, like the homepage texts. */
@ApiTags('CMS')
@ApiBearerAuth('access-token')
@RequirePermission(PERMISSION_KEYS.CONTENT_MANAGE)
@Controller('cms/brand-story')
export class BrandStoryController {
  constructor(
    private readonly getStory: GetBrandStoryUseCase,
    private readonly updateStory: UpdateBrandStoryUseCase,
  ) {}

  @Get()
  @ApiOkResponse({ type: BrandStoryResponseDto })
  async get(): Promise<BrandStoryResponseDto> {
    return BrandStoryResponseDto.fromResult(await this.getStory.execute());
  }

  @Put()
  @ApiOkResponse({ type: BrandStoryResponseDto })
  async update(
    @Body() dto: UpdateBrandStoryDto,
  ): Promise<BrandStoryResponseDto> {
    return BrandStoryResponseDto.fromResult(
      await this.updateStory.execute(dto.story),
    );
  }
}
