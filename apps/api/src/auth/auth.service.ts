import { ConflictException, Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import * as bcrypt from "bcrypt";
import { randomBytes } from "crypto";
import { PrismaService } from "../prisma/prisma.service";
import { RegisterDto } from "./dto/register.dto";
import { LoginDto } from "./dto/login.dto";
import { Role } from "@prisma/client";

function slugify(input: string): string {
  return (
    input
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") || "org"
  );
}

interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
  ) {}

  private signAccessToken(user: { id: string; organizationId: string; role: Role; email: string }): string {
    return this.jwt.sign(
      { sub: user.id, organizationId: user.organizationId, role: user.role, email: user.email },
      {
        secret: process.env.JWT_ACCESS_SECRET ?? "dev-access-secret",
        expiresIn: process.env.JWT_ACCESS_TTL ?? "15m",
      },
    );
  }

  private async issueRefreshToken(userId: string): Promise<string> {
    const raw = randomBytes(48).toString("hex");
    const tokenHash = await bcrypt.hash(raw, 10);
    const ttlDays = parseInt((process.env.JWT_REFRESH_TTL ?? "30d").replace(/[^0-9]/g, ""), 10) || 30;
    const expiresAt = new Date(Date.now() + ttlDays * 24 * 60 * 60 * 1000);
    await this.prisma.refreshToken.create({
      data: { userId, tokenHash, expiresAt },
    });
    return `${userId}.${raw}`;
  }

  private async issueTokenPair(user: { id: string; organizationId: string; role: Role; email: string }): Promise<TokenPair> {
    const accessToken = this.signAccessToken(user);
    const refreshToken = await this.issueRefreshToken(user.id);
    return { accessToken, refreshToken };
  }

  private sanitizeUser<T extends { passwordHash: string }>(user: T) {
    const { passwordHash, ...rest } = user;
    return rest;
  }

  async register(dto: RegisterDto) {
    const existing = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (existing) throw new ConflictException("Email already registered");

    const baseSlug = slugify(dto.organizationName);
    let slug = baseSlug;
    let suffix = 0;
    while (await this.prisma.organization.findUnique({ where: { slug } })) {
      suffix += 1;
      slug = `${baseSlug}-${suffix}`;
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);

    const org = await this.prisma.organization.create({
      data: {
        name: dto.organizationName,
        slug,
        users: {
          create: {
            email: dto.email,
            passwordHash,
            name: dto.name,
            role: Role.OWNER,
          },
        },
      },
      include: { users: true },
    });

    const user = org.users[0];
    const tokens = await this.issueTokenPair({
      id: user.id,
      organizationId: org.id,
      role: user.role,
      email: user.email,
    });

    return { ...tokens, user: this.sanitizeUser(user), organization: { id: org.id, name: org.name, slug: org.slug } };
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (!user) throw new UnauthorizedException("Invalid credentials");

    const valid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!valid) throw new UnauthorizedException("Invalid credentials");

    const tokens = await this.issueTokenPair({
      id: user.id,
      organizationId: user.organizationId,
      role: user.role,
      email: user.email,
    });

    return { ...tokens, user: this.sanitizeUser(user) };
  }

  async refresh(refreshToken: string) {
    const [userId, raw] = refreshToken.split(".");
    if (!userId || !raw) throw new UnauthorizedException("Malformed refresh token");

    const candidates = await this.prisma.refreshToken.findMany({
      where: { userId, revoked: false, expiresAt: { gt: new Date() } },
    });

    let matched = null;
    for (const candidate of candidates) {
      if (await bcrypt.compare(raw, candidate.tokenHash)) {
        matched = candidate;
        break;
      }
    }
    if (!matched) throw new UnauthorizedException("Invalid or expired refresh token");

    await this.prisma.refreshToken.update({ where: { id: matched.id }, data: { revoked: true } });

    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new UnauthorizedException("User no longer exists");

    const tokens = await this.issueTokenPair({
      id: user.id,
      organizationId: user.organizationId,
      role: user.role,
      email: user.email,
    });

    return tokens;
  }

  async logout(refreshToken: string) {
    const [userId, raw] = refreshToken.split(".");
    if (!userId || !raw) return { success: true };

    const candidates = await this.prisma.refreshToken.findMany({
      where: { userId, revoked: false },
    });
    for (const candidate of candidates) {
      if (await bcrypt.compare(raw, candidate.tokenHash)) {
        await this.prisma.refreshToken.update({ where: { id: candidate.id }, data: { revoked: true } });
        break;
      }
    }
    return { success: true };
  }
}
