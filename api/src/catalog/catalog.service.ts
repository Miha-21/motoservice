import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ServiceTypeDto } from './dto/service-type.dto';

@Injectable()
export class CatalogService {
  constructor(private readonly prisma: PrismaService) {}

  findServiceTypes(): Promise<ServiceTypeDto[]> {
    return this.prisma.serviceType.findMany({
      orderBy: [{ category: 'asc' }, { name: 'asc' }],
    });
  }
}
