import { BadRequestException, Injectable } from '@nestjs/common';
import type { AuthUser } from '../auth/auth-user';
import type { Motorcycle } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { NextDueDto } from '../schedule/dto/next-due.dto';
import { ScheduleService } from '../schedule/schedule.service';
import { CreateMotorcycleDto } from './dto/create-motorcycle.dto';
import { MotorcycleDto, MotorcycleListItemDto } from './dto/motorcycle.dto';
import { UpdateMotorcycleDto } from './dto/update-motorcycle.dto';
import { MotorcycleAccessService } from './motorcycle-access.service';
import { ReadingsService } from './readings.service';

@Injectable()
export class MotorcyclesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: MotorcycleAccessService,
    private readonly schedule: ScheduleService,
    private readonly readings: ReadingsService,
  ) {}

  async findAll(user: AuthUser): Promise<MotorcycleListItemDto[]> {
    const motorcycles = await this.prisma.motorcycle.findMany({
      where: { ownerId: user.id },
      orderBy: { createdAt: 'asc' },
    });
    return this.toListItems(motorcycles);
  }

  /** Doda trenutno stanje in najnujnejši poseg, vrstni red ohrani. */
  async toListItems(
    motorcycles: Motorcycle[],
  ): Promise<MotorcycleListItemDto[]> {
    const [items, schedules] = await Promise.all([
      this.withCurrentState(motorcycles),
      this.schedule.compute(motorcycles),
    ]);
    return items.map((item) => ({
      ...item,
      nextDue: schedules.get(item.id)?.[0] ?? null,
    }));
  }

  /** Naslednji posegi, najnujnejši prvi. */
  async getSchedule(user: AuthUser, id: string): Promise<NextDueDto[]> {
    const motorcycle = await this.access.assertCanRead(user, id);
    return (await this.schedule.compute([motorcycle])).get(id) ?? [];
  }

  async findOne(user: AuthUser, id: string): Promise<MotorcycleDto> {
    const motorcycle = await this.access.assertCanRead(user, id);
    return (await this.withCurrentState([motorcycle]))[0];
  }

  async create(
    user: AuthUser,
    dto: CreateMotorcycleDto,
  ): Promise<MotorcycleDto> {
    assertHoursAllowed(dto, dto.hasHourMeter ?? false);
    const motorcycle = await this.prisma.motorcycle.create({
      data: { ...toData(dto), ownerId: user.id },
    });
    return (await this.withCurrentState([motorcycle]))[0];
  }

  async update(
    user: AuthUser,
    id: string,
    dto: UpdateMotorcycleDto,
  ): Promise<MotorcycleDto> {
    const current = await this.access.assertOwner(user, id);
    assertHoursAllowed(dto, dto.hasHourMeter ?? current.hasHourMeter);
    const data = toData(dto);
    const changes = Object.fromEntries(
      Object.entries(data).filter(([, value]) => value !== undefined),
    );
    await this.readings.assertInitialValid(current, { ...current, ...changes });
    const motorcycle = await this.prisma.motorcycle.update({
      where: { id },
      data,
    });
    return (await this.withCurrentState([motorcycle]))[0];
  }

  /** Vsem motociklom hkrati doda trenutno stanje števca (ena poizvedba). */
  private async withCurrentState(
    motorcycles: Motorcycle[],
  ): Promise<MotorcycleDto[]> {
    const maxima = await this.prisma.odometerReading.groupBy({
      by: ['motorcycleId'],
      where: { motorcycleId: { in: motorcycles.map(({ id }) => id) } },
      _max: { km: true, engineHours: true },
    });
    const byId = new Map(maxima.map((row) => [row.motorcycleId, row._max]));

    return motorcycles.map((motorcycle) => {
      const max = byId.get(motorcycle.id);
      return {
        ...omitOwner(motorcycle),
        currentKm: Math.max(motorcycle.initialKm, max?.km ?? 0),
        currentHours: motorcycle.hasHourMeter
          ? Math.max(motorcycle.initialHours ?? 0, max?.engineHours ?? 0)
          : null,
      };
    });
  }
}

function omitOwner(motorcycle: Motorcycle): Omit<Motorcycle, 'ownerId'> {
  const data: Partial<Motorcycle> & Omit<Motorcycle, 'ownerId'> = {
    ...motorcycle,
  };
  delete data.ownerId;
  return data;
}

/** Datum iz zahteve pretvori v `Date`, `undefined` in `null` ohrani. */
function toData<T extends UpdateMotorcycleDto>(dto: T) {
  return {
    ...dto,
    purchaseDate: dto.purchaseDate && new Date(dto.purchaseDate),
  };
}

function assertHoursAllowed(
  dto: UpdateMotorcycleDto,
  hasHourMeter: boolean,
): void {
  if (dto.initialHours != null && !hasHourMeter) {
    throw new BadRequestException('Motocikel nima števca ur.');
  }
}
