import { Module } from '@nestjs/common';
import { MotorcycleAccessService } from './motorcycle-access.service';
import { MotorcyclesController } from './motorcycles.controller';
import { MotorcyclesService } from './motorcycles.service';
import { ReadingsService } from './readings.service';

@Module({
  controllers: [MotorcyclesController],
  providers: [MotorcyclesService, ReadingsService, MotorcycleAccessService],
  exports: [ReadingsService, MotorcycleAccessService],
})
export class MotorcyclesModule {}
