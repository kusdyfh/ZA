import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiNoContentResponse, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Public } from '../../../shared/decorators/public.decorator';
import { RequestCollaborationDto } from '../application/collaborations.dto';
import { CollaborationsService } from '../application/collaborations.service';

/** Where the store's invitation sends its form. */
@ApiTags('Storefront — Collaborations')
@Public()
@Controller('storefront/collaborations')
export class StorefrontCollaborationsController {
  constructor(private readonly collaborations: CollaborationsService) {}

  /**
   * Answers the same whether the request is new or a repeat, so it can't be
   * used to find out who has asked before. A few per visitor are enough for
   * someone with several accounts, and too few to flood staff's list.
   */
  @Throttle({ default: { limit: 5, ttl: 10 * 60_000 } })
  @Post()
  @HttpCode(204)
  @ApiNoContentResponse()
  async request(@Body() dto: RequestCollaborationDto): Promise<void> {
    await this.collaborations.request(dto);
  }
}
