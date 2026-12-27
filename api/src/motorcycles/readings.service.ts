import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { AuthUser } from '../auth/auth-user';
import { today } from '../common/dates';
import type { Motorcycle, Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateReadingDto } from './dto/create-reading.dto';
import { ReadingDto, ReadingListItemDto } from './dto/reading.dto';
import { MotorcycleAccessService } from './motorcycle-access.service';
import { startDateOf } from './start-date';

@Injectable()
export class ReadingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: MotorcycleAccessService,
  ) {}

  async create(
    user: AuthUser,
    motorcycleId: string,
    dto: CreateReadingDto,
  ): Promise<ReadingDto> {
    const motorcycle = await this.access.assertOwner(user, motorcycleId);
    if (dto.km == null && dto.engineHours == null) {
      throw new BadRequestException('Vpiši kilometre ali ure motorja.');
    }
    await this.assertValid(motorcycle, dto);
    return this.prisma.odometerReading.create({
      data: {
        motorcycleId,
        date: new Date(dto.date),
        km: dto.km,
        engineHours: dto.engineHours,
      },
      omit: { serviceId: true },
    });
  }

  /** Vsi vpisi števca, najnovejši prvi. */
  async findAll(
    user: AuthUser,
    motorcycleId: string,
  ): Promise<ReadingListItemDto[]> {
    await this.access.assertOwner(user, motorcycleId);
    const readings = await this.prisma.odometerReading.findMany({
      where: { motorcycleId },
      orderBy: [{ date: 'desc' }, { km: 'desc' }, { engineHours: 'desc' }],
    });
    return readings.map(({ serviceId, ...reading }) => ({
      ...reading,
      fromService: serviceId !== null,
    }));
  }

  /** Izbriše samostojen vpis; vpis servisa se briše skupaj s servisom. */
  async remove(
    user: AuthUser,
    motorcycleId: string,
    readingId: string,
  ): Promise<void> {
    await this.access.assertOwner(user, motorcycleId);
    const reading = await this.prisma.odometerReading.findFirst({
      where: { id: readingId, motorcycleId },
    });
    if (!reading) throw new NotFoundException('Vpis števca ne obstaja.');
    if (reading.serviceId) {
      throw new BadRequestException(
        'Vpis je nastal s servisom. Uredi ali izbriši servis.',
      );
    }
    await this.prisma.odometerReading.delete({ where: { id: readingId } });
  }

  /**
   * Spremenjeno stanje ob nakupu ne sme biti višje od poznejših vpisov.
   * Nespremenjenega ne preverja, da stare napake ne preprečijo drugih popravkov.
   */
  async assertInitialValid(
    current: Motorcycle,
    updated: Motorcycle,
  ): Promise<void> {
    const startDate = startDateOf(updated);
    if (
      updated.initialKm === current.initialKm &&
      updated.initialHours === current.initialHours &&
      startDate === startDateOf(current)
    ) {
      return;
    }
    const { _min } = await this.prisma.odometerReading.aggregate({
      where: { motorcycleId: updated.id, date: { gte: new Date(startDate) } },
      _min: { km: true, engineHours: true },
    });
    assertInitialNotAbove(updated.initialKm, _min.km, 'km');
    assertInitialNotAbove(updated.initialHours, _min.engineHours, 'h');
  }

  /**
   * Števec se ne vrti nazaj: vpis ne sme biti nižji od starejših in ne višji
   * od novejših. Od nakupa dalje ne sme biti nižji niti od začetnega stanja,
   * starejši servisi prejšnjega lastnika pa so lahko. Tako tipkarska napaka
   * ne pokvari izračuna rokov.
   */
  async assertValid(
    motorcycle: Motorcycle,
    reading: CreateReadingDto,
    ignoreServiceId?: string,
  ): Promise<void> {
    if (reading.date > today()) {
      throw new BadRequestException('Datum ne sme biti v prihodnosti.');
    }
    if (reading.engineHours != null && !motorcycle.hasHourMeter) {
      throw new BadRequestException('Motocikel nima števca ur.');
    }

    if (reading.date >= startDateOf(motorcycle)) {
      assertNotBelowInitial(reading.km, motorcycle.initialKm, 'km');
      assertNotBelowInitial(reading.engineHours, motorcycle.initialHours, 'h');
    }

    const date = new Date(reading.date);
    // Pri urejanju servisa njegov dosedanji vpis ne šteje.
    const where: Prisma.OdometerReadingWhereInput = {
      motorcycleId: motorcycle.id,
      ...(ignoreServiceId && {
        OR: [{ serviceId: null }, { serviceId: { not: ignoreServiceId } }],
      }),
    };
    const [before, after] = await Promise.all([
      this.prisma.odometerReading.aggregate({
        where: { ...where, date: { lte: date } },
        _max: { km: true, engineHours: true },
      }),
      this.prisma.odometerReading.aggregate({
        where: { ...where, date: { gt: date } },
        _min: { km: true, engineHours: true },
      }),
    ]);
    assertBetween(reading.km, before._max.km, after._min.km, 'km');
    assertBetween(
      reading.engineHours,
      before._max.engineHours,
      after._min.engineHours,
      'h',
    );
  }
}

function assertInitialNotAbove(
  initial: number | null,
  lowest: number | null,
  unit: string,
): void {
  if (initial != null && lowest != null && initial > lowest) {
    throw new BadRequestException(
      `Stanje ob nakupu je višje od poznejšega vpisa števca (${lowest} ${unit}).`,
    );
  }
}

function assertNotBelowInitial(
  value: number | null | undefined,
  initial: number | null,
  unit: string,
): void {
  if (value != null && initial != null && value < initial) {
    throw new BadRequestException(
      `Stanje števca je nižje od stanja ob nakupu (${initial} ${unit}).`,
    );
  }
}

function assertBetween(
  value: number | null | undefined,
  min: number | null,
  max: number | null,
  unit: string,
): void {
  if (value == null) return;
  if (min != null && value < min) {
    throw new BadRequestException(
      `Stanje števca je nižje od prejšnjega vpisa (${min} ${unit}).`,
    );
  }
  if (max != null && value > max) {
    throw new BadRequestException(
      `Stanje števca je višje od poznejšega vpisa (${max} ${unit}).`,
    );
  }
}
