import { Injectable, NotFoundException } from '@nestjs/common';
import type { AuthUser } from '../auth/auth-user';
import {
  AccessStatus,
  type Motorcycle,
  type Prisma,
  Role,
} from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';

/** Pogoj za dostop, ki ni preklican in še ni potekel. */
export const activeAccess = () =>
  ({
    status: AccessStatus.ACTIVE,
    validUntil: { gt: new Date() },
  }) satisfies Prisma.WorkshopAccessWhereInput;

/**
 * Edino mesto, ki odloča, kdo sme do motocikla. Tuj in neobstoječ motocikel
 * vrneta enako napako 404, da obstoja ne razkrijemo.
 */
@Injectable()
export class MotorcycleAccessService {
  constructor(private readonly prisma: PrismaService) {}

  /** Lastnik ali delavnica z veljavnim dostopom. */
  assertCanRead(user: AuthUser, motorcycleId: string): Promise<Motorcycle> {
    if (user.role === Role.WORKSHOP) {
      return this.findOrThrow({
        id: motorcycleId,
        accesses: {
          some: {
            workshopId: user.id,
            ...activeAccess(),
          },
        },
      });
    }
    return this.assertOwner(user, motorcycleId);
  }

  assertOwner(user: AuthUser, motorcycleId: string): Promise<Motorcycle> {
    return this.findOrThrow({ id: motorcycleId, ownerId: user.id });
  }

  private async findOrThrow(
    where: Prisma.MotorcycleWhereInput,
  ): Promise<Motorcycle> {
    const motorcycle = await this.prisma.motorcycle.findFirst({ where });
    if (!motorcycle) throw new NotFoundException('Motocikel ne obstaja.');
    return motorcycle;
  }
}
