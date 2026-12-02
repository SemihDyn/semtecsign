import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";

@Injectable()
export class DeviceTokenGuard implements CanActivate {
  constructor(private prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const header: string | undefined = request.headers.authorization;
    if (!header?.startsWith("Bearer ")) {
      throw new UnauthorizedException("Missing device token");
    }
    const token = header.slice("Bearer ".length);
    const screen = await this.prisma.screen.findUnique({ where: { deviceToken: token } });
    if (!screen) {
      throw new UnauthorizedException("Invalid device token");
    }
    request.screen = screen;
    return true;
  }
}
