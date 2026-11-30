import './env';
import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AuthController } from './auth/auth.controller';
import { AuthGuard } from './auth/auth.guard';
import { AuthService } from './auth/auth.service';
import { TurnstileService } from './auth/turnstile.service';
import { FairnessController } from './fairness/fairness.controller';
import { FairnessService } from './fairness/fairness.service';
import { HealthController } from './health/health.controller';
import { PrismaModule } from './prisma/prisma.module';
import { SlotsController } from './slots/slots.controller';
import { SlotsService } from './slots/slots.service';
import { WalletController } from './wallet/wallet.controller';
import { WalletService } from './wallet/wallet.service';

@Module({
  imports: [
    PrismaModule,
    // За замовчуванням 300 запитів/хв з одного IP; суворіші ліміти — на auth і spin.
    ThrottlerModule.forRoot({
      throttlers: [{ name: 'default', ttl: 60_000, limit: 300 }],
      skipIf: () => process.env.THROTTLE_DISABLED === '1',
    }),
  ],
  controllers: [HealthController, AuthController, WalletController, FairnessController, SlotsController],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    TurnstileService,
    AuthService,
    AuthGuard,
    WalletService,
    FairnessService,
    SlotsService,
  ],
})
export class AppModule {}
