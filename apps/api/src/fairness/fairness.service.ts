import { Injectable } from '@nestjs/common';
import { hashServerSeed } from '@car-casino/slot-engine';
import { PrismaService } from '../prisma/prisma.module';
import { randomToken } from '../common/crypto';
import { lockUser, type Tx } from '../common/tx';

@Injectable()
export class FairnessService {
  constructor(private readonly prisma: PrismaService) {}

  createSeedPair(tx: Tx, userId: string, clientSeed = randomToken(12)) {
    const serverSeed = randomToken(32);
    return tx.seedPair.create({
      data: { userId, serverSeed, serverSeedHash: hashServerSeed(serverSeed), clientSeed },
    });
  }

  /** Активна пара з блокуванням (викликати в транзакції після lockUser). */
  async activeForUpdate(tx: Tx, userId: string) {
    const pair = await tx.seedPair.findFirst({ where: { userId, active: true } });
    return pair ?? this.createSeedPair(tx, userId);
  }

  async current(userId: string) {
    return this.prisma.$transaction(async (tx) => {
      await lockUser(tx, userId);
      const p = await this.activeForUpdate(tx, userId);
      return { serverSeedHash: p.serverSeedHash, clientSeed: p.clientSeed, nonce: p.nonce };
    });
  }

  /** Розкриває поточний serverSeed і створює нову пару (з новим або випадковим clientSeed). */
  async rotate(userId: string, clientSeed?: string) {
    return this.prisma.$transaction(async (tx) => {
      await lockUser(tx, userId);
      const old = await this.activeForUpdate(tx, userId);
      await tx.seedPair.update({
        where: { id: old.id },
        data: { active: false, revealedAt: new Date() },
      });
      const next = await this.createSeedPair(tx, userId, clientSeed);
      return {
        revealed: {
          serverSeed: old.serverSeed,
          serverSeedHash: old.serverSeedHash,
          clientSeed: old.clientSeed,
          nonceUsed: old.nonce,
        },
        current: { serverSeedHash: next.serverSeedHash, clientSeed: next.clientSeed, nonce: next.nonce },
      };
    });
  }
}
