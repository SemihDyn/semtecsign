import { Module } from "@nestjs/common";
import { PlayerService } from "./player.service";
import { PlayerController } from "./player.controller";
import { SchedulesModule } from "../schedules/schedules.module";

@Module({
  imports: [SchedulesModule],
  controllers: [PlayerController],
  providers: [PlayerService],
})
export class PlayerModule {}
