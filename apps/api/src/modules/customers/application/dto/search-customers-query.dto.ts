import { IsString, MaxLength, MinLength } from 'class-validator';

export class SearchCustomersQueryDto {
  /** An email, a phone number or a customer id. */
  @IsString()
  @MinLength(3)
  @MaxLength(254)
  search!: string;
}
