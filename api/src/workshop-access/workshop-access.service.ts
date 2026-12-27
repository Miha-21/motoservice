import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { AuthUser } from '../auth/auth-user';
import { endOfLocalDay, toLocalDate, today } from '../common/dates';
import { AccessStatus, Prisma, Role } from '../generated/prisma/client';
import {
  activeAccess,
  MotorcycleAccessService,
} from '../motorcycles/motorcycle-access.service';
import { MotorcyclesService } from '../motorcycles/motorcycles.service';
import { PrismaService } from '../prisma/prisma.service';
import { GrantAccessDto } from './dto/grant-access.dto';
import {
  WorkshopAccessDto,
  WorkshopMotorcycleDto,
} from './dto/workshop-access.dto';

const accessSelect = {
  id: true,
  validUntil: true,
  workshop: { select: { id: true, email: true, workshopName: true } },
} satisfies Prisma.WorkshopAccessSelect;

type AccessRow = Prisma.WorkshopAccessGetPayload<{
  select: typeof accessSelect;
}>;

@Injectable()
export class WorkshopAccessService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: MotorcycleAccessService,
    private readonly motorcycles: MotorcyclesService,
  ) {}

  /** Veljavni dostopi do lastnikovega motocikla. */
  async findAll(
    user: AuthUser,
    motorcycleId: string,
  ): Promise<WorkshopAccessDto[]> {
    await this.access.assertOwner(user, motorcycleId);
    const accesses = await this.prisma.workshopAccess.findMany({
      where: { motorcycleId, ...activeAccess() },
      orderBy: { validUntil: 'asc' },
      select: accessSelect,
    });
    return accesses.map(toDto);
  }

  /** Dodeli dostop; pri isti delavnici zamenja datum in obnovi preklicanega. */
  async grant(
    user: AuthUser,
    motorcycleId: string,
    dto: GrantAccessDto,
  ): Promise<WorkshopAccessDto> {
    await this.access.assertOwner(user, motorcycleId);
    if (dto.validUntil < today()) {
      throw new BadRequestException('Datum ne sme biti v preteklosti.');
    }
    const workshop = await this.prisma.user.findFirst({
      where: { email: dto.workshopEmail, role: Role.WORKSHOP },
    });
    if (!workshop) {
      throw new BadRequestException(
        'Delavnica s tem e-poštnim naslovom ne obstaja.',
      );
    }

    const key = { motorcycleId, workshopId: workshop.id };
    const data = {
      validUntil: endOfLocalDay(dto.validUntil),
      status: AccessStatus.ACTIVE,
    };
    const access = await this.prisma.workshopAccess.upsert({
      where: { motorcycleId_workshopId: key },
      create: { ...key, ...data },
      update: data,
      select: accessSelect,
    });
    return toDto(access);
  }

  async revoke(
    user: AuthUser,
    motorcycleId: string,
    accessId: string,
  ): Promise<void> {
    await this.access.assertOwner(user, motorcycleId);
    const { count } = await this.prisma.workshopAccess.updateMany({
      where: { id: accessId, motorcycleId, status: AccessStatus.ACTIVE },
      data: { status: AccessStatus.REVOKED },
    });
    if (count === 0) throw new NotFoundException('Dostop ne obstaja.');
  }

  /** Motocikli, do katerih ima delavnica trenutno dostop. */
  async findMotorcycles(user: AuthUser): Promise<WorkshopMotorcycleDto[]> {
    const accesses = await this.prisma.workshopAccess.findMany({
      where: { workshopId: user.id, ...activeAccess() },
      orderBy: { validUntil: 'asc' },
      select: { validUntil: true, motorcycle: true },
    });
    const items = await this.motorcycles.toListItems(
      accesses.map(({ motorcycle }) => motorcycle),
    );
    return items.map((item, index) => ({
      ...item,
      accessValidUntil: toLocalDate(accesses[index].validUntil),
    }));
  }
}

function toDto(access: AccessRow): WorkshopAccessDto {
  return { ...access, validUntil: toLocalDate(access.validUntil) };
}
