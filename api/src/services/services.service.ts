import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { AuthUser } from '../auth/auth-user';
import { type Motorcycle, Prisma, Role } from '../generated/prisma/client';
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
    return services.map((service) => toDto(service, user));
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

    const service = await this.prisma.service.create({
      data: { motorcycleId, addedById: user.id, ...toData(motorcycleId, dto) },
      select: serviceSelect,
    });
    return toDto(service, user);
  }

  /** Zamenja vse podatke servisa, tudi postavke in stanje števca. */
  async update(
    user: AuthUser,
    motorcycleId: string,
    serviceId: string,
    dto: CreateServiceDto,
  ): Promise<ServiceDto> {
    const motorcycle = await this.assertCanEdit(user, motorcycleId, serviceId);
    await this.readings.assertValid(motorcycle, dto, serviceId);
    await this.assertServiceTypesExist(dto.items);

    const { items, ...data } = toData(motorcycleId, dto);
    const [, service] = await this.prisma.$transaction([
      this.prisma.odometerReading.deleteMany({ where: { serviceId } }),
      this.prisma.service.update({
        where: { id: serviceId },
        data: { ...data, items: { deleteMany: {}, ...items } },
        select: serviceSelect,
      }),
    ]);
    return toDto(service, user);
  }

  /** Izbriše servis s postavkami in njegovim vpisom števca. */
  async remove(
    user: AuthUser,
    motorcycleId: string,
    serviceId: string,
  ): Promise<void> {
    await this.assertCanEdit(user, motorcycleId, serviceId);
    await this.prisma.service.delete({ where: { id: serviceId } });
  }

  private async assertCanEdit(
    user: AuthUser,
    motorcycleId: string,
    serviceId: string,
  ): Promise<Motorcycle> {
    const motorcycle = await this.access.assertCanRead(user, motorcycleId);
    const service = await this.prisma.service.findFirst({
      where: { id: serviceId, motorcycleId },
      select: { addedById: true, createdAt: true },
    });
    if (!service) throw new NotFoundException('Servis ne obstaja.');
    if (service.addedById !== user.id) {
      throw new ForbiddenException(
        'Spremeniš lahko samo servise, ki si jih vpisal sam.',
      );
    }
    if (!isEditable(user, service.addedById, service.createdAt)) {
      throw new ForbiddenException(
        'Delavnica lahko servis spremeni samo 24 ur po vpisu.',
      );
    }
    return motorcycle;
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

const WORKSHOP_EDIT_MS = 24 * 60 * 60 * 1000;

/** Vsak ureja samo svoje vnose, delavnica pa le prvih 24 ur. */
function isEditable(user: AuthUser, addedById: string, createdAt: Date) {
  return (
    addedById === user.id &&
    (user.role !== Role.WORKSHOP ||
      Date.now() - createdAt.getTime() < WORKSHOP_EDIT_MS)
  );
}

/** Podatki servisa skupaj s postavkami in vpisom števca, če je naveden. */
function toData(motorcycleId: string, dto: CreateServiceDto) {
  const state = {
    date: new Date(dto.date),
    km: dto.km ?? null,
    engineHours: dto.engineHours ?? null,
  };
  const hasMeter = state.km !== null || state.engineHours !== null;
  return {
    ...state,
    note: dto.note || null,
    items: {
      create: dto.items.map(({ serviceTypeId, parts, price }) => ({
        serviceTypeId,
        parts: parts || null,
        price,
      })),
    },
    ...(hasMeter && { reading: { create: { motorcycleId, ...state } } }),
  };
}

/** Cene iz `Decimal` pretvori v števila, seštevek pa izračuna natančno. */
function toDto(service: ServiceRow, user: AuthUser): ServiceDto {
  const prices = service.items.flatMap(({ price }) => price ?? []);
  return {
    ...service,
    items: service.items.map((item) => ({
      ...item,
      price: item.price?.toNumber() ?? null,
    })),
    totalPrice: prices.length ? Prisma.Decimal.sum(...prices).toNumber() : null,
    canEdit: isEditable(user, service.addedBy.id, service.createdAt),
  };
}
