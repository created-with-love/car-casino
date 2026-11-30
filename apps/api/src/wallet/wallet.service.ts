import { BadRequestException, Injectable } from '@nestjs/common';
import { LedgerType } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.module';
import { DAILY_BONUS, DAILY_BONUS_COOLDOWN_MS, SIGNUP_BONUS } from '../common/constants';
import { lockUser, type Tx } from '../common/tx';

@Injectable()
export class WalletService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Єдиний спосіб змінити баланс: запис у ledger + оновлення кешу balance.
   * Викликати лише всередині транзакції, де користувач уже заблокований (lockUser).
   */
  async post(
    tx: Tx,
    userId: string,
    currentBalance: bigint,
    amount: bigint,
    type: LedgerType,
    betId?: string,
  ): Promise<bigint> {
    const balanceAfter = currentBalance + amount;
    if (balanceAfter < 0n) throw new BadRequestException('INSUFFICIENT_BALANCE');
    await tx.ledgerEntry.create({ data: { userId, amount, balanceAfter, type, betId } });
    await tx.user.update({ where: { id: userId }, data: { balance: balanceAfter } });
    return balanceAfter;
  }

  async grantSignupBonus(tx: Tx, userId: string) {
    const user = await lockUser(tx, userId);
    return this.post(tx, userId, user.balance, SIGNUP_BONUS, LedgerType.SIGNUP_BONUS);
  }

  async claimDailyBonus(userId: string) {
    return this.prisma.$transaction(async (tx) => {
      const user = await lockUser(tx, userId);
      const next = nextDailyBonusAt(user.lastDailyBonusAt);
      if (next && next > new Date()) {
        throw new BadRequestException({ message: 'DAILY_BONUS_NOT_READY', nextAt: next });
      }
      const balance = await this.post(tx, userId, user.balance, DAILY_BONUS, LedgerType.DAILY_BONUS);
      const now = new Date();
      await tx.user.update({ where: { id: userId }, data: { lastDailyBonusAt: now } });
      return { balance: Number(balance), amount: Number(DAILY_BONUS), nextDailyBonusAt: nextDailyBonusAt(now) };
    });
  }

  async summary(userId: string) {
    const u = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    return {
      balance: Number(u.balance),
      freeSpins: u.freeSpins,
      freeSpinBet: Number(u.freeSpinBet),
      nextDailyBonusAt: nextDailyBonusAt(u.lastDailyBonusAt),
    };
  }

  async ledger(userId: string, limit: number) {
    const rows = await this.prisma.ledgerEntry.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
    return rows.map((r) => ({
      id: r.id,
      type: r.type,
      amount: Number(r.amount),
      balanceAfter: Number(r.balanceAfter),
      betId: r.betId,
      createdAt: r.createdAt,
    }));
  }
}

function nextDailyBonusAt(last: Date | null): Date | null {
  return last ? new Date(last.getTime() + DAILY_BONUS_COOLDOWN_MS) : null;
}
