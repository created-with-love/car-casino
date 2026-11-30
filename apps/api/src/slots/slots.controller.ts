import { Controller, Get } from '@nestjs/common';
import { CAR_SLOT, SYMBOL_INFO } from '@car-casino/slot-engine';

/** Публічна інформація про слот для фронту: символи, paytable, лінії. */
@Controller('slots')
export class SlotsController {
  @Get('car/info')
  info() {
    return {
      rows: CAR_SLOT.rows,
      reels: CAR_SLOT.reels.length,
      symbols: SYMBOL_INFO,
      paytable: CAR_SLOT.paytable,
      paylines: CAR_SLOT.paylines,
      scatter: CAR_SLOT.scatter,
    };
  }
}
