import { Module } from '@nestjs/common';
import { CollaborationsService } from './application/collaborations.service';
import { COLLABORATION_REPOSITORY } from './domain/collaboration.repository';
import { CollaborationsController } from './http/collaborations.controller';
import { StorefrontCollaborationsController } from './http/storefront-collaborations.controller';
import { PrismaCollaborationRepository } from './infrastructure/prisma-collaboration.repository';

/**
 * The store's invitation to people with an audience: what they send from
 * the storefront, and how staff follow it up in the admin.
 */
@Module({
  controllers: [CollaborationsController, StorefrontCollaborationsController],
  providers: [
    CollaborationsService,
    {
      provide: COLLABORATION_REPOSITORY,
      useClass: PrismaCollaborationRepository,
    },
  ],
})
export class CollaborationsModule {}
