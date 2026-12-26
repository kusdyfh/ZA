import { ApiProperty } from '@nestjs/swagger';
import {
  COLLABORATION_NOTE_LIMIT,
  COLLABORATION_STATUSES,
  FOLLOWER_RANGES,
  SOCIAL_PLATFORMS,
  STORE_CONTACT_LIMITS,
  type CollaborationStatus,
  type FollowerRange,
  type SocialPlatform,
} from '@za/shared';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { ListQueryDto } from '../../../shared/pagination/list-query.dto';
import type {
  Collaboration,
  CollaborationCounts,
} from '../domain/collaboration.repository';

/** What someone with an audience sends from the store. */
export class RequestCollaborationDto {
  @ApiProperty({ example: 'sara@example.com' })
  @IsString()
  @MaxLength(STORE_CONTACT_LIMITS.email)
  email!: string;

  @ApiProperty({ enum: SOCIAL_PLATFORMS })
  @IsIn(SOCIAL_PLATFORMS)
  platform!: SocialPlatform;

  @ApiProperty({
    description:
      'Their username there, or a link to their page (which then says the network).',
    example: '@sara.style',
  })
  @IsString()
  @MaxLength(STORE_CONTACT_LIMITS.url)
  account!: string;

  @ApiProperty({
    enum: FOLLOWER_RANGES,
    description: 'Their range of followers, by its smallest number.',
  })
  @IsIn(FOLLOWER_RANGES)
  followers!: FollowerRange;
}

/** `sort=followers:desc` puts the biggest audiences first; otherwise the newest requests are. */
export class ListCollaborationsQueryDto extends ListQueryDto {
  @ApiProperty({ required: false, enum: COLLABORATION_STATUSES })
  @IsOptional()
  @IsIn(COLLABORATION_STATUSES)
  status?: CollaborationStatus;
}

export class UpdateCollaborationDto {
  @ApiProperty({ required: false, enum: COLLABORATION_STATUSES })
  @IsOptional()
  @IsIn(COLLABORATION_STATUSES)
  status?: CollaborationStatus;

  @ApiProperty({ required: false, description: 'Empty removes the note.' })
  @IsOptional()
  @IsString()
  @MaxLength(COLLABORATION_NOTE_LIMIT)
  note?: string;
}

export class CollaborationDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  email!: string;

  @ApiProperty({ enum: SOCIAL_PLATFORMS })
  platform!: SocialPlatform;

  @ApiProperty({ description: 'Lowercase, without the @.' })
  username!: string;

  @ApiProperty({ enum: FOLLOWER_RANGES })
  followers!: FollowerRange;

  @ApiProperty({ enum: COLLABORATION_STATUSES })
  status!: CollaborationStatus;

  @ApiProperty({ description: 'What staff wrote about it, or empty.' })
  note!: string;

  @ApiProperty({ description: 'When it was last sent.' })
  requestedAt!: string;

  static from(collaboration: Collaboration): CollaborationDto {
    return Object.assign(new CollaborationDto(), {
      id: collaboration.id,
      email: collaboration.email,
      platform: collaboration.platform,
      username: collaboration.username,
      followers: collaboration.followers,
      status: collaboration.status,
      note: collaboration.note,
      requestedAt: collaboration.requestedAt.toISOString(),
    });
  }
}

/** How many requests there are of each status. */
export class CollaborationCountsDto implements CollaborationCounts {
  @ApiProperty()
  NEW!: number;

  @ApiProperty()
  CONTACTED!: number;

  @ApiProperty()
  AGREED!: number;

  @ApiProperty()
  DECLINED!: number;
}
