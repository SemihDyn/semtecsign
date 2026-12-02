import { Module } from "@nestjs/common";
import { VideoWallsService } from "./video-walls.service";
import { VideoWallsController } from "./video-walls.controller";

@Module({
  controllers: [VideoWallsController],
  providers: [VideoWallsService],
  exports: [VideoWallsService],
})
export class VideoWallsModule {}
