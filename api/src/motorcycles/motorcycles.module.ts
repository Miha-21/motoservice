import { Module } from '@nestjs/common';
import { ScheduleModule } from '../schedule/schedule.module';
import { MotorcycleAccessService } from './motorcycle-access.service';
import { MotorcyclesController } from './motorcycles.controller';
import { MotorcyclesService } from './motorcycles.service';
import { ReadingsService } from './readings.service';

@Module({
  imports: [ScheduleModule],
  controllers: [MotorcyclesController],
  providers: [MotorcyclesService, ReadingsService, MotorcycleAccessService],
  exports: [MotorcyclesService, ReadingsService, MotorcycleAccessService],
})
export class MotorcyclesModule {}
