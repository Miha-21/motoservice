import { createHash, randomBytes } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import type { AuthUser } from '../auth/auth-user';
import { today } from '../common/dates';
import { MotorcycleAccessService } from '../motorcycles/motorcycle-access.service';
import { MotorcyclesService } from '../motorcycles/motorcycles.service';
import { PrismaService } from '../prisma/prisma.service';
import { ServicesService } from '../services/services.service';
import { buildHistoryPdf } from './history-pdf';

@Injectable()
export class ExportService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: MotorcycleAccessService,
    private readonly motorcycles: MotorcyclesService,
    private readonly services: ServicesService,
  ) {}

  /** Izpiše zgodovino in shrani kodo ter SHA-256 izdanega dokumenta. */
  async exportHistory(user: AuthUser, motorcycleId: string): Promise<Buffer> {
    await this.access.assertOwner(user, motorcycleId);
    const [motorcycle, services] = await Promise.all([
      this.motorcycles.findOne(user, motorcycleId),
      this.services.findAll(user, motorcycleId),
    ]);
    const code = randomBytes(6).toString('hex').toUpperCase();
    const pdf = await buildHistoryPdf({
      motorcycle,
      services,
      code,
      exportedOn: new Date(today()),
    });
    const sha256 = createHash('sha256').update(pdf).digest('hex');
    await this.prisma.pdfExport.create({
      data: { motorcycleId, code, sha256 },
    });
    return pdf;
  }
}
