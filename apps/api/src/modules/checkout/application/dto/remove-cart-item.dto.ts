import { IsNotEmpty, IsString, IsUUID, MaxLength } from 'class-validator';

export class RemoveCartItemDto {
  @IsString()
  @IsNotEmpty()
  @IsUUID()
  guestToken!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  variantId!: string;
}
