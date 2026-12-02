import { Injectable, NotFoundException } from "@nestjs/common";
import { MediaType } from "@prisma/client";
import { mkdir, writeFile, unlink } from "fs/promises";
import { join } from "path";
import { randomUUID } from "crypto";
import { PrismaService } from "../prisma/prisma.service";
import { UpdateMediaDto } from "./dto/update-media.dto";
import { CreateLinkMediaDto } from "./dto/create-link-media.dto";

function publicBaseUrl(): string {
  return process.env.PUBLIC_API_URL ?? "http://localhost:3000";
}

function uploadDir(): string {
  return process.env.UPLOAD_DIR ?? "./uploads";
}

@Injectable()
export class MediaService {
  constructor(private prisma: PrismaService) {}

  async list(organizationId: string) {
    return this.prisma.media.findMany({ where: { organizationId }, orderBy: { createdAt: "desc" } });
  }

  async createFromUpload(
    organizationId: string,
    file: { filename: string; originalname: string; mimetype: string; size: number },
    name?: string,
  ) {
    const type = file.mimetype.startsWith("video/") ? MediaType.VIDEO : MediaType.IMAGE;
    const url = `${publicBaseUrl()}/uploads/${organizationId}/${file.filename}`;

    return this.prisma.media.create({
      data: {
        organizationId,
        name: name?.trim() || file.originalname,
        type,
        url,
        sizeBytes: file.size,
      },
    });
  }

  async createLink(organizationId: string, dto: CreateLinkMediaDto) {
    if (dto.type === MediaType.URL) {
      return this.prisma.media.create({
        data: { organizationId, name: dto.name, type: MediaType.URL, url: dto.content },
      });
    }

    // HTML: persist the raw markup as a static file so the player can load it in an iframe.
    const dir = join(process.cwd(), uploadDir(), organizationId);
    await mkdir(dir, { recursive: true });
    const filename = `${randomUUID()}.html`;
    await writeFile(join(dir, filename), dto.content, "utf-8");
    const url = `${publicBaseUrl()}/uploads/${organizationId}/${filename}`;

    return this.prisma.media.create({
      data: { organizationId, name: dto.name, type: MediaType.HTML, url },
    });
  }

  async update(organizationId: string, id: string, dto: UpdateMediaDto) {
    const media = await this.prisma.media.findFirst({ where: { id, organizationId } });
    if (!media) throw new NotFoundException("Media not found");
    return this.prisma.media.update({ where: { id }, data: dto });
  }

  async remove(organizationId: string, id: string) {
    const media = await this.prisma.media.findFirst({ where: { id, organizationId } });
    if (!media) throw new NotFoundException("Media not found");

    if (media.url.startsWith(publicBaseUrl())) {
      const relative = media.url.replace(`${publicBaseUrl()}/uploads/`, "");
      const filePath = join(process.cwd(), uploadDir(), relative);
      await unlink(filePath).catch(() => undefined);
    }

    await this.prisma.media.delete({ where: { id } });
    return { success: true };
  }
}
