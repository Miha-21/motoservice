import { Module } from '@nestjs/common';
import { MotorcyclesModule } from '../motorcycles/motorcycles.module';
import { CostsController } from './costs.controller';
import { CostsService } from './costs.service';

@Module({
  imports: [MotorcyclesModule],
  controllers: [CostsController],
  providers: [CostsService],
})
export class CostsModule {}
