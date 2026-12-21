import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { Public } from '../../../shared/decorators/public.decorator';
import { GetStoreContactUseCase } from '../application/use-cases/get-store-contact.use-case';
import { PublicStoreContactResponseDto } from '../application/dto/store-contact-response.dto';

/** Public storefront read — how customers reach the store; empty fields are left for the storefront to hide. */
@ApiTags('Storefront — CMS')
@Public()
@Controller('storefront/cms/store-contact')
export class StorefrontStoreContactController {
  constructor(private readonly getContact: GetStoreContactUseCase) {}

  @Get()
  @ApiOkResponse({ type: PublicStoreContactResponseDto })
  async get(): Promise<PublicStoreContactResponseDto> {
    return PublicStoreContactResponseDto.fromResult(
      await this.getContact.execute(),
    );
  }
}
