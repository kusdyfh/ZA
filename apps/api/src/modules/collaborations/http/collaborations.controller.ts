import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import { RequirePermission } from '../../../shared/decorators/require-permission.decorator';
import type { PaginatedResult } from '../../../shared/pagination/paginate';
import { PERMISSION_KEYS } from '../../identity/domain/constants/permissions.constants';
import {
  CollaborationCountsDto,
  CollaborationDto,
  ListCollaborationsQueryDto,
  UpdateCollaborationDto,
} from '../application/collaborations.dto';
import { CollaborationsService } from '../application/collaborations.service';

/**
 * The admin's Collaborations page. `CONTENT_MANAGE`, like the homepage the
 * requests come from: the store's marketing, not its customers.
 */
@ApiTags('CMS — Collaborations')
@ApiBearerAuth('access-token')
@RequirePermission(PERMISSION_KEYS.CONTENT_MANAGE)
@Controller('cms/collaborations')
export class CollaborationsController {
  constructor(private readonly collaborations: CollaborationsService) {}

  @Get()
  @ApiOkResponse({ type: CollaborationDto, isArray: true })
  async list(
    @Query() query: ListCollaborationsQueryDto,
  ): Promise<PaginatedResult<CollaborationDto>> {
    const { data, meta } = await this.collaborations.list(query);
    return { data: data.map((item) => CollaborationDto.from(item)), meta };
  }

  @Get('counts')
  @ApiOkResponse({ type: CollaborationCountsDto })
  counts(): Promise<CollaborationCountsDto> {
    return this.collaborations.counts();
  }

  @Patch(':id')
  @ApiOkResponse({ type: CollaborationDto })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateCollaborationDto,
  ): Promise<CollaborationDto> {
    return CollaborationDto.from(await this.collaborations.update(id, dto));
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiNoContentResponse()
  async remove(@Param('id') id: string): Promise<void> {
    await this.collaborations.remove(id);
  }
}
