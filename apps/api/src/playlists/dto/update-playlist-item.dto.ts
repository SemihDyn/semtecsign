import { IsIn, IsInt, IsOptional, Min } from "class-validator";

export class UpdatePlaylistItemDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  durationSeconds?: number;

  @IsOptional()
  @IsIn(["none", "fade", "slide"])
  transition?: "none" | "fade" | "slide";
}
