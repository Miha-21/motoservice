import { BadRequestException, Injectable } from '@nestjs/common';
import type { AuthUser } from '../auth/auth-user';
import { today } from '../common/dates';
import type { Motorcycle, Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateReadingDto } from './dto/create-reading.dto';
import { ReadingDto } from './dto/reading.dto';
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

  /**
   * Števec se ne vrti nazaj: vpis ne sme biti nižji od starejših in ne višji
   * od novejših. Od nakupa dalje ne sme biti nižji niti od začetnega stanja,
   * starejši servisi prejšnjega lastnika pa so lahko. Tako tipkarska napaka ne pokvari izračuna rokov.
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
