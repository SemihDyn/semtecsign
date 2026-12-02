import { IsInt, IsOptional, IsString, Min } from "class-validator";

export class UpdateScreenDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  location?: string;

  @IsOptional()
  @IsString()
  groupId?: string | null;

  @IsOptional()
  @IsInt()
  @Min(1)
  resolutionW?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  resolutionH?: number;
}
