import { Module } from '@nestjs/common';
import { ScheduleModule as CronModule } from '@nestjs/schedule';
import { ScheduleModule } from '../schedule/schedule.module';
import { PushSender } from './push-sender';
import { PushController } from './push.controller';
import { RemindersService } from './reminders.service';

@Module({
  imports: [CronModule.forRoot(), ScheduleModule],
  controllers: [PushController],
  providers: [PushSender, RemindersService],
})
export class RemindersModule {}
