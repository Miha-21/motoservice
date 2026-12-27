import { Module } from '@nestjs/common';
import { MotorcyclesModule } from '../motorcycles/motorcycles.module';
import { ServicesModule } from '../services/services.module';
import { ExportController } from './export.controller';
import { ExportService } from './export.service';

@Module({
  imports: [MotorcyclesModule, ServicesModule],
  controllers: [ExportController],
  providers: [ExportService],
})
export class ExportModule {}
