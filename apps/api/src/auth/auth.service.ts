import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { OAuth2Client, type TokenPayload } from 'google-auth-library';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.module';
import { FairnessService } from '../fairness/fairness.service';
import { WalletService } from '../wallet/wallet.service';
import { DUMMY_PASSWORD_HASH, SESSION_TTL_MS } from '../common/constants';
import { hashPassword, randomToken, sha256, verifyPassword } from '../common/crypto';
import type { Tx } from '../common/tx';
import { tr } from '../common/i18n';
import { TurnstileService } from './turnstile.service';

export interface SessionUser {
  id: string;
  username: string;
}

const isUniqueViolation = (e: unknown) =>
  e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002';

/** Ім’я для Google-акаунта: латиниця з given_name/email + 4 випадкові цифри. */
export function usernameFrom(payload: TokenPayload): string {
  const base =
    (payload.given_name ?? '').replace(/[^a-zA-Z0-9_]/g, '') ||
    (payload.email ?? '').split('@')[0].replace(/[^a-zA-Z0-9_]/g, '') ||
    'racer';
  return `${base.slice(0, 14)}_${Math.floor(1000 + Math.random() * 9000)}`;
}

@Injectable()
export class AuthService {
  private readonly googleClient = new OAuth2Client();
  readonly googleClientId = process.env.GOOGLE_CLIENT_ID || undefined;

  constructor(
    private readonly prisma: PrismaService,
    private readonly wallet: WalletService,
    private readonly fairness: FairnessService,
    private readonly turnstile: TurnstileService,
  ) {}

  async register(username: string, password: string, captcha?: string, ip?: string) {
    await this.turnstile.verify(captcha, ip);
    const passwordHash = await hashPassword(password);
    try {
      const user = await this.prisma.$transaction((tx) => this.createUser(tx, { username, passwordHash }));
      return this.createSession(user.id);
    } catch (e) {
      if (isUniqueViolation(e)) throw new ConflictException(tr('Це ім’я вже зайняте', 'This username is already taken'));
      throw e;
    }
  }

  async login(username: string, password: string, captcha?: string, ip?: string) {
    await this.turnstile.verify(captcha, ip);
    const user = await this.prisma.user.findUnique({ where: { username } });
    if (user && !user.passwordHash) {
      throw new UnauthorizedException(
        tr('Цей акаунт створено через Google — натисни «Увійти через Google»', 'This account was created with Google — use “Continue with Google”'),
      );
    }
    // Однакова помилка (і однаковий час) для неіснуючого імені та невірного пароля.
    const ok = await verifyPassword(password, user?.passwordHash ?? DUMMY_PASSWORD_HASH);
    if (!user || !ok) throw new UnauthorizedException(tr('Невірне ім’я або пароль', 'Wrong username or password'));
    return this.createSession(user.id);
  }

  /** «Увійти через Google»: перевіряє ID token і входить в існуючий акаунт або створює новий. */
  async google(credential: string) {
    if (!this.googleClientId) throw new BadRequestException(tr('Вхід через Google не налаштовано', 'Google sign-in is not configured'));
    let payload: TokenPayload | undefined;
    try {
      const ticket = await this.googleClient.verifyIdToken({ idToken: credential, audience: this.googleClientId });
      payload = ticket.getPayload();
    } catch {
      throw new UnauthorizedException(tr('Не вдалося підтвердити вхід через Google', 'Could not verify the Google sign-in'));
    }
    if (!payload?.sub || !payload.email_verified) {
      throw new UnauthorizedException(tr('Google-акаунт без підтвердженого email', 'This Google account has no verified email'));
    }
    const googleId = payload.sub;

    const existing = await this.prisma.user.findUnique({ where: { googleId } });
    if (existing) return this.createSession(existing.id);

    // Нове ім’я може випадково збігтися з існуючим — пробуємо кілька разів.
    for (let attempt = 0; ; attempt++) {
      try {
        const user = await this.prisma.$transaction((tx) =>
          this.createUser(tx, { username: usernameFrom(payload), googleId, email: payload.email?.toLowerCase() }),
        );
        return this.createSession(user.id);
      } catch (e) {
        if (!isUniqueViolation(e) || attempt >= 4) throw e;
        // паралельний вхід тим самим Google-акаунтом уже створив користувача
        const raced = await this.prisma.user.findUnique({ where: { googleId } });
        if (raced) return this.createSession(raced.id);
      }
    }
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

  /** Новий гравець: акаунт + стартовий бонус + перша seed-пара, атомарно. */
  private async createUser(tx: Tx, data: Prisma.UserCreateInput) {
    const user = await tx.user.create({ data });
    await this.wallet.grantSignupBonus(tx, user.id);
    await this.fairness.createSeedPair(tx, user.id);
    return user;
  }

  private async createSession(userId: string) {
    const token = randomToken();
    const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
    await this.prisma.session.create({ data: { tokenHash: sha256(token), userId, expiresAt } });
    return { token, expiresAt };
  }
}
