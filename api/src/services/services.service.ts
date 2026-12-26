import { BadRequestException, Injectable } from '@nestjs/common';
import type { AuthUser } from '../auth/auth-user';
import { Prisma } from '../generated/prisma/client';
import { MotorcycleAccessService } from '../motorcycles/motorcycle-access.service';
import { ReadingsService } from '../motorcycles/readings.service';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateServiceDto,
  CreateServiceItemDto,
} from './dto/create-service.dto';
import { ServiceDto } from './dto/service.dto';

const serviceSelect = {
  id: true,
  motorcycleId: true,
  date: true,
  km: true,
  engineHours: true,
  note: true,
  createdAt: true,
  addedBy: {
    select: {
      id: true,
      firstName: true,
      lastName: true,
      role: true,
      workshopName: true,
    },
  },
  items: {
    select: {
      id: true,
      parts: true,
      price: true,
      serviceType: { select: { id: true, name: true, category: true } },
    },
  },
} satisfies Prisma.ServiceSelect;

type ServiceRow = Prisma.ServiceGetPayload<{ select: typeof serviceSelect }>;

@Injectable()
export class ServicesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: MotorcycleAccessService,
    private readonly readings: ReadingsService,
  ) {}

  /** Zgodovina servisov, najnovejši prvi. */
  async findAll(user: AuthUser, motorcycleId: string): Promise<ServiceDto[]> {
    await this.access.assertCanRead(user, motorcycleId);
    const services = await this.prisma.service.findMany({
      where: { motorcycleId },
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
      select: serviceSelect,
    });
    return services.map(toDto);
  }

  /** Servis vpiše lastnik ali delavnica z veljavnim dostopom. */
  async create(
    user: AuthUser,
    motorcycleId: string,
    dto: CreateServiceDto,
  ): Promise<ServiceDto> {
    const motorcycle = await this.access.assertCanRead(user, motorcycleId);
    await this.readings.assertValid(motorcycle, dto);
    await this.assertServiceTypesExist(dto.items);

    const state = {
      motorcycleId,
      date: new Date(dto.date),
      km: dto.km,
      engineHours: dto.engineHours,
    };
    // Servis in stanje števca se shranita skupaj ali pa sploh ne.
    const service = await this.prisma.$transaction(async (tx) => {
      if (dto.km != null || dto.engineHours != null) {
        await tx.odometerReading.create({ data: state });
      }
      return tx.service.create({
        data: {
          ...state,
          note: dto.note || null,
          addedById: user.id,
          items: {
            create: dto.items.map(({ serviceTypeId, parts, price }) => ({
              serviceTypeId,
              parts: parts || null,
              price,
            })),
          },
        },
        select: serviceSelect,
      });
    });
    return toDto(service);
  }

  private async assertServiceTypesExist(
    items: CreateServiceItemDto[],
  ): Promise<void> {
    const ids = [...new Set(items.map((item) => item.serviceTypeId))];
    const found = await this.prisma.serviceType.count({
      where: { id: { in: ids } },
    });
    if (found !== ids.length) {
      throw new BadRequestException('Izbrana vrsta posega ne obstaja.');
    }
  }
}

/** Cene iz `Decimal` pretvori v števila, seštevek pa izračuna natančno. */
function toDto(service: ServiceRow): ServiceDto {
  const prices = service.items.flatMap(({ price }) => price ?? []);
  return {
    ...service,
    items: service.items.map((item) => ({
      ...item,
      price: item.price?.toNumber() ?? null,
    })),
    totalPrice: prices.length ? Prisma.Decimal.sum(...prices).toNumber() : null,
  };
}
