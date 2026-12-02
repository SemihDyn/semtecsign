import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from "@nestjs/common";
import { Role } from "@prisma/client";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { RolesGuard } from "../common/guards/roles.guard";
import { Roles } from "../common/decorators/roles.decorator";
import { CurrentUser, AuthUser } from "../common/decorators/current-user.decorator";
import { ScreensService } from "./screens.service";
import { UpdateScreenDto } from "./dto/update-screen.dto";
import { ClaimScreenDto } from "./dto/claim-screen.dto";
import { ScreenGroupDto } from "./dto/screen-group.dto";

const EDITORS = [Role.OWNER, Role.ADMIN, Role.EDITOR];

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller()
export class ScreensController {
  constructor(private screensService: ScreensService) {}

  @Get("screens")
  list(@CurrentUser() user: AuthUser) {
    return this.screensService.list(user.organizationId);
  }

  @Get("screens/:id")
  get(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    return this.screensService.get(user.organizationId, id);
  }

  @Roles(...EDITORS)
  @Post("screens/claim")
  claim(@CurrentUser() user: AuthUser, @Body() dto: ClaimScreenDto) {
    return this.screensService.claim(user.organizationId, dto);
  }

  @Roles(...EDITORS)
  @Patch("screens/:id")
  update(@CurrentUser() user: AuthUser, @Param("id") id: string, @Body() dto: UpdateScreenDto) {
    return this.screensService.update(user.organizationId, id, dto);
  }

  @Roles(Role.OWNER, Role.ADMIN)
  @Delete("screens/:id")
  remove(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    return this.screensService.remove(user.organizationId, id);
  }

  @Roles(Role.OWNER, Role.ADMIN)
  @Post("screens/:id/regenerate-token")
  regenerateToken(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    return this.screensService.regenerateToken(user.organizationId, id);
  }

  @Get("screen-groups")
  listGroups(@CurrentUser() user: AuthUser) {
    return this.screensService.listGroups(user.organizationId);
  }

  @Roles(...EDITORS)
  @Post("screen-groups")
  createGroup(@CurrentUser() user: AuthUser, @Body() dto: ScreenGroupDto) {
    return this.screensService.createGroup(user.organizationId, dto);
  }

  @Roles(...EDITORS)
  @Patch("screen-groups/:id")
  updateGroup(@CurrentUser() user: AuthUser, @Param("id") id: string, @Body() dto: ScreenGroupDto) {
    return this.screensService.updateGroup(user.organizationId, id, dto);
  }

  @Roles(Role.OWNER, Role.ADMIN)
  @Delete("screen-groups/:id")
  removeGroup(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    return this.screensService.removeGroup(user.organizationId, id);
  }
}
