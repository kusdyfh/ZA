import { Body, Controller, Get, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { RequirePermission } from '../../../shared/decorators/require-permission.decorator';
import { PERMISSION_KEYS } from '../../identity/domain/constants/permissions.constants';
import { GetStoreFontsUseCase } from '../application/use-cases/get-store-fonts.use-case';
import { UpdateStoreFontsUseCase } from '../application/use-cases/update-store-fonts.use-case';
import { UpdateStoreFontsDto } from '../application/dto/update-store-fonts.dto';
import { StoreFontsResponseDto } from '../application/dto/store-fonts-response.dto';

/** The admin's Store fonts page — `CONTENT_MANAGE`, like the homepage texts. */
@ApiTags('CMS')
@ApiBearerAuth('access-token')
@RequirePermission(PERMISSION_KEYS.CONTENT_MANAGE)
@Controller('cms/store-fonts')
export class StoreFontsController {
  constructor(
    private readonly getFonts: GetStoreFontsUseCase,
    private readonly updateFonts: UpdateStoreFontsUseCase,
  ) {}

  @Get()
  @ApiOkResponse({ type: StoreFontsResponseDto })
  async get(): Promise<StoreFontsResponseDto> {
    return StoreFontsResponseDto.fromResult(await this.getFonts.execute());
  }

  @Put()
  @ApiOkResponse({ type: StoreFontsResponseDto })
  async update(
    @Body() dto: UpdateStoreFontsDto,
  ): Promise<StoreFontsResponseDto> {
    return StoreFontsResponseDto.fromResult(
      await this.updateFonts.execute({
        display: dto.fonts.display,
        body: dto.fonts.body,
        script: dto.fonts.script,
      }),
    );
  }
}
