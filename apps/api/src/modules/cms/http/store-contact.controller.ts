import { Body, Controller, Get, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { RequirePermission } from '../../../shared/decorators/require-permission.decorator';
import { PERMISSION_KEYS } from '../../identity/domain/constants/permissions.constants';
import { GetStoreContactUseCase } from '../application/use-cases/get-store-contact.use-case';
import { UpdateStoreContactUseCase } from '../application/use-cases/update-store-contact.use-case';
import { UpdateStoreContactDto } from '../application/dto/update-store-contact.dto';
import { StoreContactResponseDto } from '../application/dto/store-contact-response.dto';

/** The admin's Contact & social page — `CONTENT_MANAGE`, like the homepage texts. */
@ApiTags('CMS')
@ApiBearerAuth('access-token')
@RequirePermission(PERMISSION_KEYS.CONTENT_MANAGE)
@Controller('cms/store-contact')
export class StoreContactController {
  constructor(
    private readonly getContact: GetStoreContactUseCase,
    private readonly updateContact: UpdateStoreContactUseCase,
  ) {}

  @Get()
  @ApiOkResponse({ type: StoreContactResponseDto })
  async get(): Promise<StoreContactResponseDto> {
    return StoreContactResponseDto.fromResult(await this.getContact.execute());
  }

  @Put()
  @ApiOkResponse({ type: StoreContactResponseDto })
  async update(
    @Body() dto: UpdateStoreContactDto,
  ): Promise<StoreContactResponseDto> {
    return StoreContactResponseDto.fromResult(
      await this.updateContact.execute(dto.contact),
    );
  }
}
