import { IsEnum, IsIn, IsString, MinLength } from "class-validator";
import { MediaType } from "@prisma/client";

export class CreateLinkMediaDto {
  @IsString()
  @MinLength(1)
  name!: string;

  @IsEnum(MediaType)
  @IsIn([MediaType.URL, MediaType.HTML])
  type!: MediaType;

  @IsString()
  @MinLength(1)
  content!: string;
}
