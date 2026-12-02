import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import * as bcrypt from "bcrypt";
import { PrismaService } from "../prisma/prisma.service";
import { CreateUserDto } from "./dto/create-user.dto";
import { UpdateUserDto } from "./dto/update-user.dto";

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  private sanitize<T extends { passwordHash: string }>(user: T) {
    const { passwordHash, ...rest } = user;
    return rest;
  }

  async list(organizationId: string) {
    const users = await this.prisma.user.findMany({ where: { organizationId }, orderBy: { createdAt: "asc" } });
    return users.map((u) => this.sanitize(u));
  }

  async create(organizationId: string, dto: CreateUserDto) {
    const existing = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (existing) throw new ConflictException("Email already registered");
    const passwordHash = await bcrypt.hash(dto.password, 12);
    const user = await this.prisma.user.create({
      data: { organizationId, email: dto.email, name: dto.name, role: dto.role, passwordHash },
    });
    return this.sanitize(user);
  }

  async update(organizationId: string, userId: string, dto: UpdateUserDto) {
    const user = await this.prisma.user.findFirst({ where: { id: userId, organizationId } });
    if (!user) throw new NotFoundException("User not found");
    const updated = await this.prisma.user.update({ where: { id: userId }, data: dto });
    return this.sanitize(updated);
  }

  async remove(organizationId: string, userId: string) {
    const user = await this.prisma.user.findFirst({ where: { id: userId, organizationId } });
    if (!user) throw new NotFoundException("User not found");
    await this.prisma.user.delete({ where: { id: userId } });
    return { success: true };
  }
}
