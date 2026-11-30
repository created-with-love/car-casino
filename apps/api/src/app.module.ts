import './env';
import { Module } from '@nestjs/common';
import { HealthController } from './health/health.controller';
import { PrismaModule } from './prisma/prisma.module';
import { SlotsController } from './slots/slots.controller';

@Module({
  imports: [PrismaModule],
  controllers: [HealthController, SlotsController],
})
export class AppModule {}
