import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { randomBytes } from "crypto";
import { Screen, ScreenStatus } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { UpdateScreenDto } from "./dto/update-screen.dto";
import { ClaimScreenDto } from "./dto/claim-screen.dto";
import { ScreenGroupDto } from "./dto/screen-group.dto";

const STALE_AFTER_SECONDS = 90;

function generateDeviceToken(): string {
  return randomBytes(32).toString("hex");
}

/** Derives live online/offline status from lastSeenAt instead of trusting
 * a stored value, so a player that silently dies shows up as offline
 * without needing a background sweep job. */
function withEffectiveStatus<T extends Screen>(screen: T): T {
  if (screen.status === ScreenStatus.PAIRING) return screen;
  const isStale = !screen.lastSeenAt || Date.now() - screen.lastSeenAt.getTime() > STALE_AFTER_SECONDS * 1000;
  return { ...screen, status: isStale ? ScreenStatus.OFFLINE : ScreenStatus.ONLINE };
}

@Injectable()
export class ScreensService {
  constructor(private prisma: PrismaService) {}

  async list(organizationId: string) {
    const screens = await this.prisma.screen.findMany({
      where: { organizationId },
      include: { group: true, videoWallCell: { include: { videoWall: true } } },
      orderBy: { createdAt: "desc" },
    });
    return screens.map(withEffectiveStatus);
  }

  async get(organizationId: string, id: string) {
    const screen = await this.prisma.screen.findFirst({
      where: { id, organizationId },
      include: { group: true, videoWallCell: { include: { videoWall: true } } },
    });
    if (!screen) throw new NotFoundException("Screen not found");
    return withEffectiveStatus(screen);
  }

  async claim(organizationId: string, dto: ClaimScreenDto) {
    const pairing = await this.prisma.pairingRequest.findUnique({ where: { code: dto.pairingCode } });
    if (!pairing || pairing.claimedAt || pairing.expiresAt < new Date()) {
      throw new BadRequestException("Pairing code is invalid or expired");
    }

    const deviceToken = generateDeviceToken();

    const screen = await this.prisma.screen.create({
      data: {
        organizationId,
        name: dto.name,
        location: dto.location,
        status: ScreenStatus.ONLINE,
        deviceToken,
        lastSeenAt: new Date(),
      },
    });

    await this.prisma.pairingRequest.update({
      where: { id: pairing.id },
      data: { claimedAt: new Date(), deviceToken, screenId: screen.id },
    });

    return screen;
  }

  async update(organizationId: string, id: string, dto: UpdateScreenDto) {
    await this.get(organizationId, id);
    if (dto.groupId) {
      const group = await this.prisma.screenGroup.findFirst({ where: { id: dto.groupId, organizationId } });
      if (!group) throw new BadRequestException("Screen group not found");
    }
    return this.prisma.screen.update({ where: { id }, data: dto });
  }

  async remove(organizationId: string, id: string) {
    await this.get(organizationId, id);
    await this.prisma.screen.delete({ where: { id } });
    return { success: true };
  }

  async regenerateToken(organizationId: string, id: string) {
    await this.get(organizationId, id);
    const deviceToken = generateDeviceToken();
    return this.prisma.screen.update({ where: { id }, data: { deviceToken, status: ScreenStatus.PAIRING } });
  }

  // --- Screen groups ---

  async listGroups(organizationId: string) {
    return this.prisma.screenGroup.findMany({
      where: { organizationId },
      include: { screens: true },
      orderBy: { createdAt: "desc" },
    });
  }

  async createGroup(organizationId: string, dto: ScreenGroupDto) {
    return this.prisma.screenGroup.create({ data: { organizationId, name: dto.name } });
  }

  async updateGroup(organizationId: string, id: string, dto: ScreenGroupDto) {
    const group = await this.prisma.screenGroup.findFirst({ where: { id, organizationId } });
    if (!group) throw new NotFoundException("Screen group not found");
    return this.prisma.screenGroup.update({ where: { id }, data: dto });
  }

  async removeGroup(organizationId: string, id: string) {
    const group = await this.prisma.screenGroup.findFirst({ where: { id, organizationId } });
    if (!group) throw new NotFoundException("Screen group not found");
    await this.prisma.screenGroup.delete({ where: { id } });
    return { success: true };
  }
}
