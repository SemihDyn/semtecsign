import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { PlaylistDto } from "./dto/playlist.dto";
import { AddPlaylistItemDto } from "./dto/add-playlist-item.dto";
import { UpdatePlaylistItemDto } from "./dto/update-playlist-item.dto";
import { ReorderItemsDto } from "./dto/reorder-items.dto";

const itemInclude = { items: { include: { media: true }, orderBy: { order: "asc" as const } } };

@Injectable()
export class PlaylistsService {
  constructor(private prisma: PrismaService) {}

  list(organizationId: string) {
    return this.prisma.playlist.findMany({
      where: { organizationId },
      include: itemInclude,
      orderBy: { createdAt: "desc" },
    });
  }

  async get(organizationId: string, id: string) {
    const playlist = await this.prisma.playlist.findFirst({ where: { id, organizationId }, include: itemInclude });
    if (!playlist) throw new NotFoundException("Playlist not found");
    return playlist;
  }

  create(organizationId: string, dto: PlaylistDto) {
    return this.prisma.playlist.create({ data: { organizationId, name: dto.name }, include: itemInclude });
  }

  async update(organizationId: string, id: string, dto: PlaylistDto) {
    await this.get(organizationId, id);
    return this.prisma.playlist.update({ where: { id }, data: dto, include: itemInclude });
  }

  async remove(organizationId: string, id: string) {
    await this.get(organizationId, id);
    await this.prisma.playlist.delete({ where: { id } });
    return { success: true };
  }

  async addItem(organizationId: string, playlistId: string, dto: AddPlaylistItemDto) {
    await this.get(organizationId, playlistId);
    const media = await this.prisma.media.findFirst({ where: { id: dto.mediaId, organizationId } });
    if (!media) throw new BadRequestException("Media not found");

    const last = await this.prisma.playlistItem.findFirst({
      where: { playlistId },
      orderBy: { order: "desc" },
    });

    return this.prisma.playlistItem.create({
      data: {
        playlistId,
        mediaId: dto.mediaId,
        order: (last?.order ?? -1) + 1,
        durationSeconds: dto.durationSeconds ?? 10,
        transition: dto.transition ?? "fade",
      },
      include: { media: true },
    });
  }

  async updateItem(organizationId: string, playlistId: string, itemId: string, dto: UpdatePlaylistItemDto) {
    await this.get(organizationId, playlistId);
    const item = await this.prisma.playlistItem.findFirst({ where: { id: itemId, playlistId } });
    if (!item) throw new NotFoundException("Playlist item not found");
    return this.prisma.playlistItem.update({ where: { id: itemId }, data: dto, include: { media: true } });
  }

  async removeItem(organizationId: string, playlistId: string, itemId: string) {
    await this.get(organizationId, playlistId);
    const item = await this.prisma.playlistItem.findFirst({ where: { id: itemId, playlistId } });
    if (!item) throw new NotFoundException("Playlist item not found");
    await this.prisma.playlistItem.delete({ where: { id: itemId } });
    return { success: true };
  }

  async reorderItems(organizationId: string, playlistId: string, dto: ReorderItemsDto) {
    await this.get(organizationId, playlistId);
    const items = await this.prisma.playlistItem.findMany({ where: { playlistId } });
    const validIds = new Set(items.map((i) => i.id));
    if (dto.itemIds.length !== items.length || !dto.itemIds.every((id) => validIds.has(id))) {
      throw new BadRequestException("itemIds must match the playlist's current items exactly");
    }

    await this.prisma.$transaction(
      dto.itemIds.map((id, index) => this.prisma.playlistItem.update({ where: { id }, data: { order: index } })),
    );

    return this.get(organizationId, playlistId);
  }
}
