import { Injectable } from '@nestjs/common';
import type { AuthUser } from '../auth/auth-user';
import { today } from '../common/dates';
import { Prisma } from '../generated/prisma/client';
import { MotorcycleAccessService } from '../motorcycles/motorcycle-access.service';
import { PrismaService } from '../prisma/prisma.service';
import { CostsDto } from './dto/costs.dto';

const ZERO = new Prisma.Decimal(0);

@Injectable()
export class CostsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: MotorcycleAccessService,
  ) {}

  /** Stroški servisov v letu, po mesecih in vrstah posegov. */
  async find(
    user: AuthUser,
    motorcycleId: string,
    year = Number(today().slice(0, 4)),
  ): Promise<CostsDto> {
    await this.access.assertOwner(user, motorcycleId);
    const items = await this.prisma.serviceItem.findMany({
      where: { service: { motorcycleId }, price: { gt: 0 } },
      select: {
        price: true,
        service: { select: { date: true } },
        serviceType: { select: { id: true, name: true } },
      },
    });

    // Datumi servisov so shranjeni kot polnoč po UTC.
    const years = new Set(items.map((i) => i.service.date.getUTCFullYear()));
    const months = Array<Prisma.Decimal>(12).fill(ZERO);
    const types = new Map<string, { name: string; total: Prisma.Decimal }>();
    let total = ZERO;
    for (const { price, service, serviceType } of items) {
      if (!price || service.date.getUTCFullYear() !== year) continue;
      const month = service.date.getUTCMonth();
      const { id, name } = serviceType;
      total = total.add(price);
      months[month] = months[month].add(price);
      types.set(id, { name, total: price.add(types.get(id)?.total ?? ZERO) });
    }

    return {
      year,
      total: total.toNumber(),
      months: months.map((sum) => sum.toNumber()),
      byType: [...types]
        .map(([serviceTypeId, { name, total: sum }]) => ({
          serviceTypeId,
          name,
          total: sum.toNumber(),
        }))
        .sort(
          (a, b) => b.total - a.total || a.name.localeCompare(b.name, 'sl'),
        ),
      years: [...years].sort((a, b) => b - a),
    };
  }
}
