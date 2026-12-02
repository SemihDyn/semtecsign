import { IsDateString, IsEnum, IsInt, IsOptional, IsString, Matches, Max, Min, MinLength, ValidateIf } from "class-validator";
import { ScheduleTargetType } from "@prisma/client";

const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

export class CreateScheduleDto {
  @IsString()
  @MinLength(1)
  name!: string;

  @IsEnum(ScheduleTargetType)
  targetType!: ScheduleTargetType;

  @ValidateIf((o) => o.targetType === ScheduleTargetType.SCREEN)
  @IsString()
  screenId?: string;

  @ValidateIf((o) => o.targetType === ScheduleTargetType.SCREEN_GROUP)
  @IsString()
  screenGroupId?: string;

  @ValidateIf((o) => o.targetType === ScheduleTargetType.VIDEO_WALL)
  @IsString()
  videoWallId?: string;

  @IsString()
  playlistId!: string;

  @IsDateString()
  startDate!: string;

  @IsOptional()
  @IsDateString()
  endDate?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(127)
  daysOfWeek?: number;

  @IsOptional()
  @Matches(TIME_RE, { message: "startTime must be HH:MM" })
  startTime?: string;

  @IsOptional()
  @Matches(TIME_RE, { message: "endTime must be HH:MM" })
  endTime?: string;

  @IsOptional()
  @IsInt()
  priority?: number;
}
