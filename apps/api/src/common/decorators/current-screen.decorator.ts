import { createParamDecorator, ExecutionContext } from "@nestjs/common";
import { Screen } from "@prisma/client";

export const CurrentScreen = createParamDecorator((_data: unknown, ctx: ExecutionContext): Screen => {
  const request = ctx.switchToHttp().getRequest();
  return request.screen;
});
