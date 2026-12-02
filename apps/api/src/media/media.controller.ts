import { Body, Controller, Delete, Get, Param, Patch, Post, UploadedFile, UseGuards, UseInterceptors, BadRequestException } from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { diskStorage } from "multer";
import { mkdirSync } from "fs";
import { join } from "path";
import { randomUUID } from "crypto";
import { Role } from "@prisma/client";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { RolesGuard } from "../common/guards/roles.guard";
import { Roles } from "../common/decorators/roles.decorator";
import { CurrentUser, AuthUser } from "../common/decorators/current-user.decorator";
import { MediaService } from "./media.service";
import { UpdateMediaDto } from "./dto/update-media.dto";
import { CreateLinkMediaDto } from "./dto/create-link-media.dto";

const EDITORS = [Role.OWNER, Role.ADMIN, Role.EDITOR];
const MAX_UPLOAD_BYTES = 500 * 1024 * 1024;

function uploadRoot(): string {
  return process.env.UPLOAD_DIR ?? "./uploads";
}

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller("media")
export class MediaController {
  constructor(private mediaService: MediaService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.mediaService.list(user.organizationId);
  }

  @Roles(...EDITORS)
  @Post("upload")
  @UseInterceptors(
    FileInterceptor("file", {
      storage: diskStorage({
        destination: (req, _file, cb) => {
          const user = (req as any).user as AuthUser;
          const dir = join(process.cwd(), uploadRoot(), user.organizationId);
          mkdirSync(dir, { recursive: true });
          cb(null, dir);
        },
        filename: (_req, file, cb) => {
          const ext = file.originalname.includes(".") ? file.originalname.split(".").pop() : undefined;
          cb(null, ext ? `${randomUUID()}.${ext}` : randomUUID());
        },
      }),
      limits: { fileSize: MAX_UPLOAD_BYTES },
      fileFilter: (_req, file, cb) => {
        const allowed = /^(image|video)\//.test(file.mimetype);
        cb(allowed ? null : new BadRequestException("Only image or video files are allowed"), allowed);
      },
    }),
  )
  upload(@CurrentUser() user: AuthUser, @UploadedFile() file: Express.Multer.File, @Body("name") name?: string) {
    if (!file) throw new BadRequestException("No file uploaded");
    return this.mediaService.createFromUpload(user.organizationId, file, name);
  }

  @Roles(...EDITORS)
  @Post("link")
  createLink(@CurrentUser() user: AuthUser, @Body() dto: CreateLinkMediaDto) {
    return this.mediaService.createLink(user.organizationId, dto);
  }

  @Roles(...EDITORS)
  @Patch(":id")
  update(@CurrentUser() user: AuthUser, @Param("id") id: string, @Body() dto: UpdateMediaDto) {
    return this.mediaService.update(user.organizationId, id, dto);
  }

  @Roles(...EDITORS)
  @Delete(":id")
  remove(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    return this.mediaService.remove(user.organizationId, id);
  }
}
