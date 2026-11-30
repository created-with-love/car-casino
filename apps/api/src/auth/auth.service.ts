import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.module';
import { FairnessService } from '../fairness/fairness.service';
import { WalletService } from '../wallet/wallet.service';
import { DUMMY_PASSWORD_HASH, SESSION_TTL_MS } from '../common/constants';
import { hashPassword, randomToken, sha256, verifyPassword } from '../common/crypto';

export interface SessionUser {
  id: string;
  username: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly wallet: WalletService,
    private readonly fairness: FairnessService,
  ) {}

  async register(username: string, password: string) {
    const passwordHash = await hashPassword(password);
    try {
      const user = await this.prisma.$transaction(async (tx) => {
        const user = await tx.user.create({ data: { username, passwordHash } });
        await this.wallet.grantSignupBonus(tx, user.id);
        await this.fairness.createSeedPair(tx, user.id);
        return user;
      });
      return this.createSession(user.id);
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
        throw new ConflictException('Це ім’я вже зайняте');
      }
      throw e;
    }
  }

  async login(username: string, password: string) {
    const user = await this.prisma.user.findUnique({ where: { username } });
    const ok = await verifyPassword(password, user?.passwordHash ?? DUMMY_PASSWORD_HASH);
    if (!user || !ok) throw new UnauthorizedException('Невірне ім’я або пароль');
    return this.createSession(user.id);
  }

  async logout(token: string | undefined) {
    if (token) await this.prisma.session.deleteMany({ where: { tokenHash: sha256(token) } });
  }

  async userFromToken(token: string | undefined): Promise<SessionUser | null> {
    if (!token) return null;
    const session = await this.prisma.session.findUnique({
      where: { tokenHash: sha256(token) },
      include: { user: { select: { id: true, username: true } } },
    });
    if (!session || session.expiresAt < new Date()) return null;
    return session.user;
  }

  private async createSession(userId: string) {
    const token = randomToken();
    const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
    await this.prisma.session.create({ data: { tokenHash: sha256(token), userId, expiresAt } });
    return { token, expiresAt };
  }
}
