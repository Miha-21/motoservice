import { Injectable } from '@nestjs/common';
import { today, toDateOnly, toLocalDate } from '../common/dates';
import type { Motorcycle } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { computeSchedule, type NextDue } from './next-due';

/** Pripravi podatke iz baze za čisto funkcijo `computeSchedule`. */
@Injectable()
export class ScheduleService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Naslednji posegi za vsak motocikel (ključ je id). Število poizvedb ni
   * odvisno od števila motociklov. Pravice preveri klicatelj.
   */
  async compute(motorcycles: Motorcycle[]): Promise<Map<string, NextDue[]>> {
    if (motorcycles.length === 0) return new Map();
    const where = { motorcycleId: { in: motorcycles.map(({ id }) => id) } };
    const [serviceTypes, readings, services] = await Promise.all([
      this.prisma.serviceType.findMany({ orderBy: { id: 'asc' } }),
      this.prisma.odometerReading.findMany({ where }),
      this.prisma.service.findMany({
        where,
        orderBy: [{ date: 'asc' }, { createdAt: 'asc' }],
        select: {
          motorcycleId: true,
          date: true,
          km: true,
          engineHours: true,
          items: { select: { serviceTypeId: true } },
        },
      }),
    ]);
    const now = today();

    return new Map(
      motorcycles.map((motorcycle) => [
        motorcycle.id,
        computeSchedule({
          motorcycle: {
            hasHourMeter: motorcycle.hasHourMeter,
            startDate: motorcycle.purchaseDate
              ? toDateOnly(motorcycle.purchaseDate)
              : toLocalDate(motorcycle.createdAt),
            initialKm: motorcycle.initialKm,
            initialHours: motorcycle.initialHours,
          },
          readings: readings
            .filter((row) => row.motorcycleId === motorcycle.id)
            .map((row) => ({ ...row, date: toDateOnly(row.date) })),
          services: services
            .filter((row) => row.motorcycleId === motorcycle.id)
            .map(({ items, ...row }) => ({
              ...row,
              date: toDateOnly(row.date),
              serviceTypeIds: items.map((item) => item.serviceTypeId),
            })),
          serviceTypes,
          today: now,
        }),
      ]),
    );
  }
}
