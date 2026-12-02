import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { CreateVideoWallDto } from "./dto/create-video-wall.dto";
import { UpdateVideoWallDto } from "./dto/update-video-wall.dto";
import { AssignCellDto } from "./dto/assign-cell.dto";

@Injectable()
export class VideoWallsService {
  constructor(private prisma: PrismaService) {}

  async list(organizationId: string) {
    return this.prisma.videoWall.findMany({
      where: { organizationId },
      include: { cells: { include: { screen: true } } },
      orderBy: { createdAt: "desc" },
    });
  }

  async get(organizationId: string, id: string) {
    const wall = await this.prisma.videoWall.findFirst({
      where: { id, organizationId },
      include: { cells: { include: { screen: true } } },
    });
    if (!wall) throw new NotFoundException("Video wall not found");
    return wall;
  }

  async create(organizationId: string, dto: CreateVideoWallDto) {
    return this.prisma.videoWall.create({
      data: {
        organizationId,
        name: dto.name,
        rows: dto.rows,
        cols: dto.cols,
        canvasWidth: dto.canvasWidth ?? 1920 * dto.cols,
        canvasHeight: dto.canvasHeight ?? 1080 * dto.rows,
      },
    });
  }

  async update(organizationId: string, id: string, dto: UpdateVideoWallDto) {
    const wall = await this.get(organizationId, id);
    const rows = dto.rows ?? wall.rows;
    const cols = dto.cols ?? wall.cols;

    const updated = await this.prisma.videoWall.update({
      where: { id },
      data: { ...dto, rows, cols },
    });

    // Drop any cell that no longer fits inside a shrunken grid.
    await this.prisma.videoWallCell.deleteMany({
      where: { videoWallId: id, OR: [{ row: { gte: rows } }, { col: { gte: cols } }] },
    });

    return updated;
  }

  async remove(organizationId: string, id: string) {
    await this.get(organizationId, id);
    await this.prisma.videoWall.delete({ where: { id } });
    return { success: true };
  }

  async assignCell(organizationId: string, wallId: string, dto: AssignCellDto) {
    const wall = await this.get(organizationId, wallId);
    if (dto.row >= wall.rows || dto.col >= wall.cols) {
      throw new BadRequestException(`Cell (${dto.row}, ${dto.col}) is outside the ${wall.rows}x${wall.cols} grid`);
    }

    const screen = await this.prisma.screen.findFirst({ where: { id: dto.screenId, organizationId } });
    if (!screen) throw new BadRequestException("Screen not found");

    // A screen can only belong to one wall cell; moving it clears its old slot.
    await this.prisma.videoWallCell.deleteMany({ where: { screenId: dto.screenId } });
    // Replace whatever currently occupies this (row, col), if anything.
    await this.prisma.videoWallCell.deleteMany({ where: { videoWallId: wallId, row: dto.row, col: dto.col } });

    return this.prisma.videoWallCell.create({
      data: { videoWallId: wallId, screenId: dto.screenId, row: dto.row, col: dto.col },
      include: { screen: true },
    });
  }

  async unassignCell(organizationId: string, wallId: string, screenId: string) {
    await this.get(organizationId, wallId);
    await this.prisma.videoWallCell.deleteMany({ where: { videoWallId: wallId, screenId } });
    return { success: true };
  }
}
