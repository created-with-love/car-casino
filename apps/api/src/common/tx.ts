import type { PrismaService } from '../prisma/prisma.module';

/** Клієнт усередині інтерактивної транзакції. */
export type Tx = Parameters<Parameters<PrismaService['$transaction']>[0]>[0];

export interface LockedUser {
  id: string;
  balance: bigint;
  freeSpins: number;
  freeSpinBet: bigint;
  lastDailyBonusAt: Date | null;
}

/**
 * SELECT … FOR UPDATE: усі операції з балансом одного користувача виконуються
 * строго по черзі — паралельні запити чекають, поки попередня транзакція завершиться.
 */
export async function lockUser(tx: Tx, userId: string): Promise<LockedUser> {
  const rows = await tx.$queryRaw<LockedUser[]>`
    SELECT "id", "balance", "freeSpins", "freeSpinBet", "lastDailyBonusAt"
    FROM "User" WHERE "id" = ${userId} FOR UPDATE`;
  if (!rows[0]) throw new Error(`User ${userId} not found`);
  return rows[0];
}
