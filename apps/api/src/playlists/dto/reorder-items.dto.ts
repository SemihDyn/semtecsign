import { IsArray, IsString } from "class-validator";

export class ReorderItemsDto {
  @IsArray()
  @IsString({ each: true })
  itemIds!: string[];
}
