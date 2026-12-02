import { IsString, MinLength } from "class-validator";

export class PlaylistDto {
  @IsString()
  @MinLength(1)
  name!: string;
}
