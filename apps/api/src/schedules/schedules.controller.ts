import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from "@nestjs/common";
import { Role } from "@prisma/client";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { RolesGuard } from "../common/guards/roles.guard";
import { Roles } from "../common/decorators/roles.decorator";
import { CurrentUser, AuthUser } from "../common/decorators/current-user.decorator";
import { SchedulesService } from "./schedules.service";
import { CreateScheduleDto } from "./dto/create-schedule.dto";
import { UpdateScheduleDto } from "./dto/update-schedule.dto";

const EDITORS = [Role.OWNER, Role.ADMIN, Role.EDITOR];

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller("schedules")
export class SchedulesController {
  constructor(private schedulesService: SchedulesService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.schedulesService.list(user.organizationId);
  }

  @Get(":id")
  get(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    return this.schedulesService.get(user.organizationId, id);
  }

  @Roles(...EDITORS)
  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateScheduleDto) {
    return this.schedulesService.create(user.organizationId, dto);
  }

  @Roles(...EDITORS)
  @Patch(":id")
  update(@CurrentUser() user: AuthUser, @Param("id") id: string, @Body() dto: UpdateScheduleDto) {
    return this.schedulesService.update(user.organizationId, id, dto);
  }

  @Roles(Role.OWNER, Role.ADMIN)
  @Delete(":id")
  remove(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    return this.schedulesService.remove(user.organizationId, id);
  }
}
