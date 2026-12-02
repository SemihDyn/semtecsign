import { Body, Controller, Get, Param, Post, UseGuards } from "@nestjs/common";
import { Screen } from "@prisma/client";
import { DeviceTokenGuard } from "../common/guards/device-token.guard";
import { CurrentScreen } from "../common/decorators/current-screen.decorator";
import { PlayerService } from "./player.service";
import { HeartbeatDto } from "./dto/heartbeat.dto";

@Controller("player")
export class PlayerController {
  constructor(private playerService: PlayerService) {}

  @Post("pairing-code")
  createPairingCode() {
    return this.playerService.createPairingCode();
  }

  @Get("pairing-status/:code")
  pairingStatus(@Param("code") code: string) {
    return this.playerService.getPairingStatus(code.toUpperCase());
  }

  @UseGuards(DeviceTokenGuard)
  @Post("heartbeat")
  heartbeat(@CurrentScreen() screen: Screen, @Body() dto: HeartbeatDto) {
    return this.playerService.heartbeat(screen, dto);
  }

  @UseGuards(DeviceTokenGuard)
  @Get("now-playing")
  nowPlaying(@CurrentScreen() screen: Screen) {
    return this.playerService.nowPlaying(screen.id);
  }
}
