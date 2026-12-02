import { IsInt, IsOptional, IsString, Max, Min, MinLength } from "class-validator";

export class UpdateVideoWallDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  name?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(10)
  rows?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(10)
  cols?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  canvasWidth?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  canvasHeight?: number;
}
