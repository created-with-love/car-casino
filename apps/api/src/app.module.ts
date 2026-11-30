import './env';
import { Module } from '@nestjs/common';
import { AuthController } from './auth/auth.controller';
import { AuthGuard } from './auth/auth.guard';
import { AuthService } from './auth/auth.service';
import { FairnessController } from './fairness/fairness.controller';
import { FairnessService } from './fairness/fairness.service';
import { HealthController } from './health/health.controller';
import { PrismaModule } from './prisma/prisma.module';
import { SlotsController } from './slots/slots.controller';
import { SlotsService } from './slots/slots.service';
import { WalletController } from './wallet/wallet.controller';
import { WalletService } from './wallet/wallet.service';

@Module({
  imports: [PrismaModule],
  controllers: [HealthController, AuthController, WalletController, FairnessController, SlotsController],
  providers: [AuthService, AuthGuard, WalletService, FairnessService, SlotsService],
})
export class AppModule {}
