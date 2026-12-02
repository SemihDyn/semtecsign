import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from "@nestjs/common";
import { Role } from "@prisma/client";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { RolesGuard } from "../common/guards/roles.guard";
import { Roles } from "../common/decorators/roles.decorator";
import { CurrentUser, AuthUser } from "../common/decorators/current-user.decorator";
import { VideoWallsService } from "./video-walls.service";
import { CreateVideoWallDto } from "./dto/create-video-wall.dto";
import { UpdateVideoWallDto } from "./dto/update-video-wall.dto";
import { AssignCellDto } from "./dto/assign-cell.dto";

const EDITORS = [Role.OWNER, Role.ADMIN, Role.EDITOR];

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller("video-walls")
export class VideoWallsController {
  constructor(private videoWallsService: VideoWallsService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.videoWallsService.list(user.organizationId);
  }

  @Get(":id")
  get(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    return this.videoWallsService.get(user.organizationId, id);
  }

  @Roles(...EDITORS)
  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateVideoWallDto) {
    return this.videoWallsService.create(user.organizationId, dto);
  }

  @Roles(...EDITORS)
  @Patch(":id")
  update(@CurrentUser() user: AuthUser, @Param("id") id: string, @Body() dto: UpdateVideoWallDto) {
    return this.videoWallsService.update(user.organizationId, id, dto);
  }

  @Roles(Role.OWNER, Role.ADMIN)
  @Delete(":id")
  remove(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    return this.videoWallsService.remove(user.organizationId, id);
  }

  @Roles(...EDITORS)
  @Post(":id/cells")
  assignCell(@CurrentUser() user: AuthUser, @Param("id") id: string, @Body() dto: AssignCellDto) {
    return this.videoWallsService.assignCell(user.organizationId, id, dto);
  }

  @Roles(...EDITORS)
  @Delete(":id/cells/:screenId")
  unassignCell(@CurrentUser() user: AuthUser, @Param("id") id: string, @Param("screenId") screenId: string) {
    return this.videoWallsService.unassignCell(user.organizationId, id, screenId);
  }
}
