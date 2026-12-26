import { Module } from '@nestjs/common';
import { MotorcyclesModule } from '../motorcycles/motorcycles.module';
import { ServicesController } from './services.controller';
import { ServicesService } from './services.service';

@Module({
  imports: [MotorcyclesModule],
  controllers: [ServicesController],
  providers: [ServicesService],
})
export class ServicesModule {}
