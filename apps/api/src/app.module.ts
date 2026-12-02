import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { PrismaModule } from "./prisma/prisma.module";
import { AuthModule } from "./auth/auth.module";
import { UsersModule } from "./users/users.module";
import { ScreensModule } from "./screens/screens.module";
import { VideoWallsModule } from "./video-walls/video-walls.module";
import { MediaModule } from "./media/media.module";
import { PlaylistsModule } from "./playlists/playlists.module";
import { SchedulesModule } from "./schedules/schedules.module";
import { PlayerModule } from "./player/player.module";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AuthModule,
    UsersModule,
    ScreensModule,
    VideoWallsModule,
    MediaModule,
    PlaylistsModule,
    SchedulesModule,
    PlayerModule,
  ],
})
export class AppModule {}
