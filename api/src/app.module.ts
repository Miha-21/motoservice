import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './auth/auth.module';
import { CatalogModule } from './catalog/catalog.module';
import { CostsModule } from './costs/costs.module';
import { ExportModule } from './export/export.module';
import { HealthModule } from './health/health.module';
import { MotorcyclesModule } from './motorcycles/motorcycles.module';
import { PrismaModule } from './prisma/prisma.module';
import { RemindersModule } from './reminders/reminders.module';
import { ServicesModule } from './services/services.module';
import { UsersModule } from './users/users.module';
import { WorkshopAccessModule } from './workshop-access/workshop-access.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AuthModule,
    UsersModule,
    CatalogModule,
    MotorcyclesModule,
    ServicesModule,
    RemindersModule,
    WorkshopAccessModule,
    ExportModule,
    CostsModule,
    HealthModule,
  ],
})
export class AppModule {}
