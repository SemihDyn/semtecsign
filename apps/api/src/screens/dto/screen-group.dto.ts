import { IsString, MinLength } from "class-validator";

export class ScreenGroupDto {
  @IsString()
  @MinLength(1)
  name!: string;
}
