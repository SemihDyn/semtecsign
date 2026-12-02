import { Body, Controller, Delete, Get, Param, Patch, Post, Put, UseGuards } from "@nestjs/common";
import { Role } from "@prisma/client";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { RolesGuard } from "../common/guards/roles.guard";
import { Roles } from "../common/decorators/roles.decorator";
import { CurrentUser, AuthUser } from "../common/decorators/current-user.decorator";
import { PlaylistsService } from "./playlists.service";
import { PlaylistDto } from "./dto/playlist.dto";
import { AddPlaylistItemDto } from "./dto/add-playlist-item.dto";
import { UpdatePlaylistItemDto } from "./dto/update-playlist-item.dto";
import { ReorderItemsDto } from "./dto/reorder-items.dto";

const EDITORS = [Role.OWNER, Role.ADMIN, Role.EDITOR];

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller("playlists")
export class PlaylistsController {
  constructor(private playlistsService: PlaylistsService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.playlistsService.list(user.organizationId);
  }

  @Get(":id")
  get(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    return this.playlistsService.get(user.organizationId, id);
  }

  @Roles(...EDITORS)
  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: PlaylistDto) {
    return this.playlistsService.create(user.organizationId, dto);
  }

  @Roles(...EDITORS)
  @Patch(":id")
  update(@CurrentUser() user: AuthUser, @Param("id") id: string, @Body() dto: PlaylistDto) {
    return this.playlistsService.update(user.organizationId, id, dto);
  }

  @Roles(Role.OWNER, Role.ADMIN)
  @Delete(":id")
  remove(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    return this.playlistsService.remove(user.organizationId, id);
  }

  @Roles(...EDITORS)
  @Post(":id/items")
  addItem(@CurrentUser() user: AuthUser, @Param("id") id: string, @Body() dto: AddPlaylistItemDto) {
    return this.playlistsService.addItem(user.organizationId, id, dto);
  }

  @Roles(...EDITORS)
  @Patch(":id/items/:itemId")
  updateItem(
    @CurrentUser() user: AuthUser,
    @Param("id") id: string,
    @Param("itemId") itemId: string,
    @Body() dto: UpdatePlaylistItemDto,
  ) {
    return this.playlistsService.updateItem(user.organizationId, id, itemId, dto);
  }

  @Roles(...EDITORS)
  @Delete(":id/items/:itemId")
  removeItem(@CurrentUser() user: AuthUser, @Param("id") id: string, @Param("itemId") itemId: string) {
    return this.playlistsService.removeItem(user.organizationId, id, itemId);
  }

  @Roles(...EDITORS)
  @Put(":id/items/reorder")
  reorder(@CurrentUser() user: AuthUser, @Param("id") id: string, @Body() dto: ReorderItemsDto) {
    return this.playlistsService.reorderItems(user.organizationId, id, dto);
  }
}
