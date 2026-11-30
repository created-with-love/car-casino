import { ConflictException, Injectable } from '@nestjs/common';
import { spin, type SpinResult } from '@car-casino/slot-engine';
import { LedgerType, type Bet, type SeedPair } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.module';
import { FairnessService } from '../fairness/fairness.service';
import { WalletService } from '../wallet/wallet.service';
import { lockUser } from '../common/tx';

export const CAR_SLOT_GAME = 'car-slot';

@Injectable()
export class SlotsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly wallet: WalletService,
    private readonly fairness: FairnessService,
  ) {}

  /**
   * Один оберт в одній транзакції:
   * lock user → idempotency → seed/nonce → результат → ledger (BET, WIN) → Bet.
   * Якщо є free spins — оберт безкоштовний зі ставкою, з якою їх виграно.
   */
  async spin(userId: string, requestedBet: number, idempotencyKey: string) {
    return this.prisma.$transaction(async (tx) => {
      const user = await lockUser(tx, userId);

      const existing = await tx.bet.findUnique({
        where: { userId_idempotencyKey: { userId, idempotencyKey } },
        include: { seedPair: true },
      });
      if (existing) {
        if (!existing.freeSpin && Number(existing.amount) !== requestedBet) {
          throw new ConflictException('Idempotency key reused with different bet');
        }
        return { ...toSpinResponse(existing, existing.seedPair), replayed: true, ...(await this.wallet.summary(userId)) };
      }

      const freeSpin = user.freeSpins > 0;
      const bet = freeSpin ? user.freeSpinBet : BigInt(requestedBet);

      const pair = await this.fairness.activeForUpdate(tx, userId);
      const result = spin({
        serverSeed: pair.serverSeed,
        clientSeed: pair.clientSeed,
        nonce: pair.nonce,
        bet: Number(bet),
        freeSpin,
      });
      await tx.seedPair.update({ where: { id: pair.id }, data: { nonce: { increment: 1 } } });

      const record = await tx.bet.create({
        data: {
          userId,
          game: CAR_SLOT_GAME,
          amount: bet,
          freeSpin,
          payout: BigInt(result.totalWin),
          seedPairId: pair.id,
          nonce: pair.nonce,
          result: result as object,
          idempotencyKey,
        },
      });

      let balance = user.balance;
      if (!freeSpin) balance = await this.wallet.post(tx, userId, balance, -bet, LedgerType.BET, record.id);
      if (result.totalWin > 0) {
        balance = await this.wallet.post(tx, userId, balance, BigInt(result.totalWin), LedgerType.WIN, record.id);
      }

      const freeSpins = user.freeSpins - (freeSpin ? 1 : 0) + result.freeSpinsAwarded;
      const freeSpinBet = result.freeSpinsAwarded > 0 && !freeSpin ? bet : user.freeSpinBet;
      await tx.user.update({
        where: { id: userId },
        data: { freeSpins, freeSpinBet: freeSpins > 0 ? freeSpinBet : 0n },
      });

      return {
        ...toSpinResponse(record, pair),
        replayed: false,
        balance: Number(balance),
        freeSpins,
        freeSpinBet: freeSpins > 0 ? Number(freeSpinBet) : 0,
      };
    });
  }

  async history(userId: string, limit: number) {
    const bets = await this.prisma.bet.findMany({
      where: { userId, game: CAR_SLOT_GAME },
      orderBy: { createdAt: 'desc' },
      take: limit,
      include: { seedPair: true },
    });
    return bets.map((b) => toSpinResponse(b, b.seedPair));
  }
}

/** serverSeed показуємо тільки для вже розкритих (неактивних) пар. */
function toSpinResponse(bet: Bet, pair: SeedPair) {
  return {
    betId: bet.id,
    bet: Number(bet.amount),
    freeSpin: bet.freeSpin,
    payout: Number(bet.payout),
    result: bet.result as unknown as SpinResult,
    createdAt: bet.createdAt,
    fairness: {
      serverSeedHash: pair.serverSeedHash,
      serverSeed: pair.active ? null : pair.serverSeed,
      clientSeed: pair.clientSeed,
      nonce: bet.nonce,
    },
  };
}
