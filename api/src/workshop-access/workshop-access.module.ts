import { Module } from '@nestjs/common';
import { MotorcyclesModule } from '../motorcycles/motorcycles.module';
import { WorkshopAccessController } from './workshop-access.controller';
import { WorkshopAccessService } from './workshop-access.service';
import { WorkshopController } from './workshop.controller';

@Module({
  imports: [MotorcyclesModule],
  controllers: [WorkshopAccessController, WorkshopController],
  providers: [WorkshopAccessService],
})
export class WorkshopAccessModule {}
