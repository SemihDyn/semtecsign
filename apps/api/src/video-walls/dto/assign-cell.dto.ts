import { IsInt, IsString, Min } from "class-validator";

export class AssignCellDto {
  @IsString()
  screenId!: string;

  @IsInt()
  @Min(0)
  row!: number;

  @IsInt()
  @Min(0)
  col!: number;
}
