import {
  Body,
  Controller,
  DefaultValuePipe,
  Get,
  HttpCode,
  ParseIntPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { BET_OPTIONS, CAR_SLOT, SYMBOL_INFO } from '@car-casino/slot-engine';
import { AuthGuard, CurrentUser } from '../auth/auth.guard';
import type { SessionUser } from '../auth/auth.service';
import { SpinDto } from './slots.dto';
import { SlotsService } from './slots.service';

@Controller('slots/car')
export class SlotsController {
  constructor(private readonly slots: SlotsService) {}

  /** Публічна інформація про слот для фронту: символи, paytable, лінії. */
  @Get('info')
  info() {
    return {
      rows: CAR_SLOT.rows,
      reels: CAR_SLOT.reels.length,
      symbols: SYMBOL_INFO,
      paytable: CAR_SLOT.paytable,
      paylines: CAR_SLOT.paylines,
      scatter: CAR_SLOT.scatter,
      betOptions: BET_OPTIONS,
    };
  }

  @Post('spin')
  @Throttle({ default: { limit: 120, ttl: 60_000 } })
  @HttpCode(200)
  @UseGuards(AuthGuard)
  spin(@CurrentUser() user: SessionUser, @Body() dto: SpinDto) {
    return this.slots.spin(user.id, dto.bet, dto.idempotencyKey);
  }

  @Get('history')
  @UseGuards(AuthGuard)
  history(
    @CurrentUser() user: SessionUser,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number,
  ) {
    return this.slots.history(user.id, Math.min(Math.max(limit, 1), 100));
  }
}
