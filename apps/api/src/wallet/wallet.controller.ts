import { Controller, Get, HttpCode, ParseIntPipe, Post, Query, UseGuards, DefaultValuePipe } from '@nestjs/common';
import { AuthGuard, CurrentUser } from '../auth/auth.guard';
import type { SessionUser } from '../auth/auth.service';
import { WalletService } from './wallet.service';

@Controller('wallet')
@UseGuards(AuthGuard)
export class WalletController {
  constructor(private readonly wallet: WalletService) {}

  @Get()
  summary(@CurrentUser() user: SessionUser) {
    return this.wallet.summary(user.id);
  }

  @Post('daily-bonus')
  @HttpCode(200)
  daily(@CurrentUser() user: SessionUser) {
    return this.wallet.claimDailyBonus(user.id);
  }

  @Get('ledger')
  ledger(
    @CurrentUser() user: SessionUser,
    @Query('limit', new DefaultValuePipe(50), ParseIntPipe) limit: number,
  ) {
    return this.wallet.ledger(user.id, Math.min(Math.max(limit, 1), 200));
  }
}
