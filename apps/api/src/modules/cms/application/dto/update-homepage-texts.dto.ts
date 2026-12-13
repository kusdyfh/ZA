import { ApiProperty } from '@nestjs/swagger';
import { IsObject } from 'class-validator';

/** The homepage's texts, by field key. Every field is sent on each save; an empty one goes back to its default. */
export class UpdateHomepageTextsDto {
  @ApiProperty({
    type: 'object',
    additionalProperties: { type: 'string' },
    example: {
      'hero.title': 'Find your fit.',
      'lookbook.title': 'The ZA Edit',
    },
    description:
      'Field key → text. Unknown keys are ignored; an empty text restores the default.',
  })
  @IsObject()
  texts!: Record<string, unknown>;
}
