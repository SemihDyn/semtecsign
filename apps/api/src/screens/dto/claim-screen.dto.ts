import { IsOptional, IsString, MinLength } from "class-validator";

export class ClaimScreenDto {
  @IsString()
  @MinLength(4)
  pairingCode!: string;

  @IsString()
  @MinLength(1)
  name!: string;

  @IsOptional()
  @IsString()
  location?: string;
}
