import { IsInt, IsOptional, IsString, Min } from "class-validator";

export class HeartbeatDto {
  @IsOptional()
  @IsString()
  ipAddress?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  resolutionW?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  resolutionH?: number;
}
