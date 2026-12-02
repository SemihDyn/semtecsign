import { IsIn, IsInt, IsOptional, IsString, Min } from "class-validator";

export class AddPlaylistItemDto {
  @IsString()
  mediaId!: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  durationSeconds?: number;

  @IsOptional()
  @IsIn(["none", "fade", "slide"])
  transition?: "none" | "fade" | "slide";
}
