import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Role } from '../generated/prisma/client';
import type { AuthUser } from './auth-user';
import { Roles } from './decorators';
import { RolesGuard } from './roles.guard';

class TestController {
  @Roles(Role.OWNER, Role.WORKSHOP)
  restricted(this: void) {}

  open(this: void) {}
}

describe('RolesGuard', () => {
  const guard = new RolesGuard(new Reflector());
  const context = (handler: () => void, user?: AuthUser) =>
    ({
      getHandler: () => handler,
      getClass: () => TestController,
      switchToHttp: () => ({ getRequest: () => ({ user }) }),
    }) as unknown as ExecutionContext;
  const { restricted, open } = TestController.prototype;

  it('brez @Roles spusti vsakogar', () => {
    expect(guard.canActivate(context(open))).toBe(true);
  });

  it.each([Role.OWNER, Role.WORKSHOP])('spusti dovoljeno vlogo %s', (role) => {
    expect(guard.canActivate(context(restricted, { id: 'u', role }))).toBe(
      true,
    );
  });

  it('zavrne druge vloge in neprijavljene', () => {
    expect(() =>
      guard.canActivate(context(restricted, { id: 'u', role: Role.ADMIN })),
    ).toThrow(ForbiddenException);
    expect(() => guard.canActivate(context(restricted))).toThrow(
      ForbiddenException,
    );
  });
});
