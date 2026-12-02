import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { Prisma, Screen, ScheduleTargetType, VideoWall, VideoWallCell } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { CreateScheduleDto } from "./dto/create-schedule.dto";
import { UpdateScheduleDto } from "./dto/update-schedule.dto";

const playlistInclude = {
  playlist: { include: { items: { include: { media: true }, orderBy: { order: "asc" as const } } } },
};

type ScreenWithPlacement = Screen & {
  videoWallCell?: (VideoWallCell & { videoWall: VideoWall }) | null;
};

function targetSpecificityRank(type: ScheduleTargetType): number {
  // Lower is more specific; a schedule aimed at the exact screen wins ties.
  switch (type) {
    case ScheduleTargetType.SCREEN:
      return 0;
    case ScheduleTargetType.VIDEO_WALL:
      return 1;
    case ScheduleTargetType.SCREEN_GROUP:
      return 2;
  }
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

function isWithinTimeWindow(startTime: string, endTime: string, now: Date): boolean {
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const start = toMinutes(startTime);
  const end = toMinutes(endTime);
  if (start <= end) return nowMinutes >= start && nowMinutes <= end;
  // Overnight window, e.g. 22:00 - 06:00
  return nowMinutes >= start || nowMinutes <= end;
}

function todayBit(now: Date): number {
  const jsDay = now.getDay(); // 0 = Sunday
  const bits = [64, 1, 2, 4, 8, 16, 32]; // Sun, Mon, Tue, Wed, Thu, Fri, Sat
  return bits[jsDay];
}

@Injectable()
export class SchedulesService {
  constructor(private prisma: PrismaService) {}

  list(organizationId: string) {
    return this.prisma.schedule.findMany({
      where: { organizationId },
      include: { ...playlistInclude, screen: true, screenGroup: true, videoWall: true },
      orderBy: [{ priority: "desc" }, { createdAt: "desc" }],
    });
  }

  async get(organizationId: string, id: string) {
    const schedule = await this.prisma.schedule.findFirst({
      where: { id, organizationId },
      include: { ...playlistInclude, screen: true, screenGroup: true, videoWall: true },
    });
    if (!schedule) throw new NotFoundException("Schedule not found");
    return schedule;
  }

  private async assertTargetBelongsToOrg(organizationId: string, dto: CreateScheduleDto | UpdateScheduleDto) {
    if (dto.targetType === ScheduleTargetType.SCREEN) {
      if (!dto.screenId) throw new BadRequestException("screenId is required for SCREEN target");
      const exists = await this.prisma.screen.findFirst({ where: { id: dto.screenId, organizationId } });
      if (!exists) throw new BadRequestException("Screen not found");
    } else if (dto.targetType === ScheduleTargetType.SCREEN_GROUP) {
      if (!dto.screenGroupId) throw new BadRequestException("screenGroupId is required for SCREEN_GROUP target");
      const exists = await this.prisma.screenGroup.findFirst({ where: { id: dto.screenGroupId, organizationId } });
      if (!exists) throw new BadRequestException("Screen group not found");
    } else if (dto.targetType === ScheduleTargetType.VIDEO_WALL) {
      if (!dto.videoWallId) throw new BadRequestException("videoWallId is required for VIDEO_WALL target");
      const exists = await this.prisma.videoWall.findFirst({ where: { id: dto.videoWallId, organizationId } });
      if (!exists) throw new BadRequestException("Video wall not found");
    }
  }

  async create(organizationId: string, dto: CreateScheduleDto) {
    await this.assertTargetBelongsToOrg(organizationId, dto);
    const playlist = await this.prisma.playlist.findFirst({ where: { id: dto.playlistId, organizationId } });
    if (!playlist) throw new BadRequestException("Playlist not found");

    return this.prisma.schedule.create({
      data: {
        organizationId,
        name: dto.name,
        targetType: dto.targetType,
        screenId: dto.targetType === ScheduleTargetType.SCREEN ? dto.screenId : undefined,
        screenGroupId: dto.targetType === ScheduleTargetType.SCREEN_GROUP ? dto.screenGroupId : undefined,
        videoWallId: dto.targetType === ScheduleTargetType.VIDEO_WALL ? dto.videoWallId : undefined,
        playlistId: dto.playlistId,
        startDate: new Date(dto.startDate),
        endDate: dto.endDate ? new Date(dto.endDate) : undefined,
        daysOfWeek: dto.daysOfWeek ?? 127,
        startTime: dto.startTime ?? "00:00",
        endTime: dto.endTime ?? "23:59",
        priority: dto.priority ?? 0,
      },
      include: { ...playlistInclude, screen: true, screenGroup: true, videoWall: true },
    });
  }

  async update(organizationId: string, id: string, dto: UpdateScheduleDto) {
    await this.get(organizationId, id);
    if (dto.targetType) await this.assertTargetBelongsToOrg(organizationId, dto as CreateScheduleDto);

    const data: Prisma.ScheduleUpdateInput = { ...dto };
    if (dto.startDate) data.startDate = new Date(dto.startDate);
    if (dto.endDate) data.endDate = new Date(dto.endDate);

    return this.prisma.schedule.update({
      where: { id },
      data,
      include: { ...playlistInclude, screen: true, screenGroup: true, videoWall: true },
    });
  }

  async remove(organizationId: string, id: string) {
    await this.get(organizationId, id);
    await this.prisma.schedule.delete({ where: { id } });
    return { success: true };
  }

  /**
   * Picks the single schedule that should be playing right now on `screen`,
   * considering direct screen schedules, its screen-group schedules, and —
   * if the screen sits in a video wall cell — the wall's schedules.
   */
  async resolveActiveSchedule(screen: ScreenWithPlacement, now = new Date()) {
    const orConditions: Prisma.ScheduleWhereInput[] = [{ targetType: ScheduleTargetType.SCREEN, screenId: screen.id }];
    if (screen.groupId) {
      orConditions.push({ targetType: ScheduleTargetType.SCREEN_GROUP, screenGroupId: screen.groupId });
    }
    if (screen.videoWallCell) {
      orConditions.push({ targetType: ScheduleTargetType.VIDEO_WALL, videoWallId: screen.videoWallCell.videoWallId });
    }

    const candidates = await this.prisma.schedule.findMany({
      where: {
        organizationId: screen.organizationId,
        OR: orConditions,
        startDate: { lte: now },
        AND: [{ OR: [{ endDate: null }, { endDate: { gte: now } }] }],
      },
      include: playlistInclude,
    });

    const bit = todayBit(now);
    const active = candidates.filter(
      (s) => (s.daysOfWeek & bit) !== 0 && isWithinTimeWindow(s.startTime, s.endTime, now),
    );

    active.sort((a, b) => {
      if (b.priority !== a.priority) return b.priority - a.priority;
      const rankDiff = targetSpecificityRank(a.targetType) - targetSpecificityRank(b.targetType);
      if (rankDiff !== 0) return rankDiff;
      return b.updatedAt.getTime() - a.updatedAt.getTime();
    });

    return active[0] ?? null;
  }
}
