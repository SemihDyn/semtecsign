import { Injectable, NotFoundException } from "@nestjs/common";
import { Screen, ScreenStatus } from "@prisma/client";
import { randomInt } from "crypto";
import { PrismaService } from "../prisma/prisma.service";
import { SchedulesService } from "../schedules/schedules.service";
import { HeartbeatDto } from "./dto/heartbeat.dto";
import { NowPlayingResponse } from "@semtecsign/shared";

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O or 1/I
const PAIRING_TTL_MINUTES = 15;
const POLL_INTERVAL_SECONDS = 15;

function generateCode(): string {
  let code = "";
  for (let i = 0; i < 6; i++) code += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  return code;
}

@Injectable()
export class PlayerService {
  constructor(
    private prisma: PrismaService,
    private schedulesService: SchedulesService,
  ) {}

  async createPairingCode() {
    let code = generateCode();
    while (await this.prisma.pairingRequest.findUnique({ where: { code } })) {
      code = generateCode();
    }
    const expiresAt = new Date(Date.now() + PAIRING_TTL_MINUTES * 60 * 1000);
    await this.prisma.pairingRequest.create({ data: { code, expiresAt } });
    return { pairingCode: code, expiresInSeconds: PAIRING_TTL_MINUTES * 60 };
  }

  async getPairingStatus(code: string) {
    const pairing = await this.prisma.pairingRequest.findUnique({ where: { code } });
    if (!pairing || pairing.expiresAt < new Date()) {
      return { claimed: false, expired: true };
    }
    if (!pairing.claimedAt) {
      return { claimed: false, expired: false };
    }
    return { claimed: true, deviceToken: pairing.deviceToken, screenId: pairing.screenId };
  }

  async heartbeat(screen: Screen, dto: HeartbeatDto) {
    await this.prisma.screen.update({
      where: { id: screen.id },
      data: {
        lastSeenAt: new Date(),
        status: ScreenStatus.ONLINE,
        ipAddress: dto.ipAddress ?? screen.ipAddress,
        resolutionW: dto.resolutionW ?? screen.resolutionW,
        resolutionH: dto.resolutionH ?? screen.resolutionH,
      },
    });
    return { ok: true, pollIntervalSeconds: POLL_INTERVAL_SECONDS };
  }

  async nowPlaying(screenId: string): Promise<NowPlayingResponse> {
    const screen = await this.prisma.screen.findUnique({
      where: { id: screenId },
      include: { videoWallCell: { include: { videoWall: true } } },
    });
    if (!screen) throw new NotFoundException("Screen not found");

    const schedule = await this.schedulesService.resolveActiveSchedule(screen);

    const videoWallCell = screen.videoWallCell
      ? {
          wallId: screen.videoWallCell.videoWallId,
          wallName: screen.videoWallCell.videoWall.name,
          rows: screen.videoWallCell.videoWall.rows,
          cols: screen.videoWallCell.videoWall.cols,
          row: screen.videoWallCell.row,
          col: screen.videoWallCell.col,
          canvasWidth: screen.videoWallCell.videoWall.canvasWidth,
          canvasHeight: screen.videoWallCell.videoWall.canvasHeight,
        }
      : null;

    if (!schedule) {
      return {
        screen: { id: screen.id, name: screen.name },
        videoWallCell,
        playlist: null,
        fallbackMessage: "Şu anda aktif bir zamanlama yok",
        serverTime: new Date().toISOString(),
        pollIntervalSeconds: POLL_INTERVAL_SECONDS,
      };
    }

    return {
      screen: { id: screen.id, name: screen.name },
      videoWallCell,
      playlist: {
        id: schedule.playlist.id,
        name: schedule.playlist.name,
        items: schedule.playlist.items.map((item) => ({
          id: item.id,
          order: item.order,
          durationSeconds: item.durationSeconds,
          transition: item.transition as "none" | "fade" | "slide",
          media: { id: item.media.id, type: item.media.type, url: item.media.url, name: item.media.name },
        })),
      },
      serverTime: new Date().toISOString(),
      pollIntervalSeconds: POLL_INTERVAL_SECONDS,
    };
  }
}
