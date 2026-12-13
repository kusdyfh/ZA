import { Body, Controller, Get, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { RequirePermission } from '../../../shared/decorators/require-permission.decorator';
import { PERMISSION_KEYS } from '../../identity/domain/constants/permissions.constants';
import { GetHomepageTextsUseCase } from '../application/use-cases/get-homepage-texts.use-case';
import { UpdateHomepageTextsUseCase } from '../application/use-cases/update-homepage-texts.use-case';
import { UpdateHomepageTextsDto } from '../application/dto/update-homepage-texts.dto';
import { HomepageTextsResponseDto } from '../application/dto/homepage-texts-response.dto';

/** The admin's Homepage texts editor — `CONTENT_MANAGE`, like the CMS pages. */
@ApiTags('CMS')
@ApiBearerAuth('access-token')
@RequirePermission(PERMISSION_KEYS.CONTENT_MANAGE)
@Controller('cms/homepage-texts')
export class HomepageTextsController {
  constructor(
    private readonly getTexts: GetHomepageTextsUseCase,
    private readonly updateTexts: UpdateHomepageTextsUseCase,
  ) {}

  @Get()
  @ApiOkResponse({ type: HomepageTextsResponseDto })
  async get(): Promise<HomepageTextsResponseDto> {
    return HomepageTextsResponseDto.fromResult(await this.getTexts.execute());
  }

  @Put()
  @ApiOkResponse({ type: HomepageTextsResponseDto })
  async update(
    @Body() dto: UpdateHomepageTextsDto,
  ): Promise<HomepageTextsResponseDto> {
    return HomepageTextsResponseDto.fromResult(
      await this.updateTexts.execute(dto.texts),
    );
  }
}
