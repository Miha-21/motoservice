import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { SaveServiceTypeDto } from './dto/save-service-type.dto';
import { ServiceTypeDto } from './dto/service-type.dto';
import { toSlug } from './slug';

@Injectable()
export class CatalogService {
  constructor(private readonly prisma: PrismaService) {}

  findServiceTypes(): Promise<ServiceTypeDto[]> {
    return this.prisma.serviceType.findMany({
      orderBy: [{ category: 'asc' }, { name: 'asc' }],
    });
  }

  /** Oznaka nastane iz naziva in se pozneje ne spreminja. */
  async createServiceType(dto: SaveServiceTypeDto): Promise<ServiceTypeDto> {
    const id = toSlug(dto.name);
    if (!id) {
      throw new BadRequestException('Naziv mora vsebovati črke ali številke.');
    }
    await this.assertNameFree(dto.name);
    try {
      return await this.prisma.serviceType.create({
        data: { id, ...toData(dto) },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw nameTaken();
      }
      throw error;
    }
  }

  /** Zamenja vse podatke. Roki se računajo sproti, zato veljajo takoj. */
  async updateServiceType(
    id: string,
    dto: SaveServiceTypeDto,
  ): Promise<ServiceTypeDto> {
    const current = await this.prisma.serviceType.findUnique({ where: { id } });
    if (!current) throw new NotFoundException('Vrsta posega ne obstaja.');
    await this.assertNameFree(dto.name, id);
    return this.prisma.serviceType.update({ where: { id }, data: toData(dto) });
  }

  private async assertNameFree(name: string, ownId?: string): Promise<void> {
    const taken = await this.prisma.serviceType.findFirst({
      where: {
        name: { equals: name, mode: 'insensitive' },
        id: { not: ownId },
      },
    });
    if (taken) throw nameTaken();
  }
}

const nameTaken = () =>
  new ConflictException('Vrsta posega s takim nazivom že obstaja.');

const toData = (dto: SaveServiceTypeDto) => ({
  name: dto.name,
  category: dto.category,
  intervalKm: dto.intervalKm ?? null,
  intervalHours: dto.intervalHours ?? null,
  intervalMonths: dto.intervalMonths ?? null,
});
