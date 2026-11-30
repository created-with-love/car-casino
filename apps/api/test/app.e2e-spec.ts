import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { randomUUID } from 'node:crypto';
import { hashServerSeed, spin } from '@car-casino/slot-engine';
import { AppModule } from '../src/app.module';
import { setupApp } from '../src/setup-app';
import { PrismaService } from '../src/prisma/prisma.module';
import { AuthService } from '../src/auth/auth.service';

// Тести реєструють десятки гравців з одного IP; rate limit перевіряється окремо нижче.
process.env.THROTTLE_DISABLED = '1';
process.env.GOOGLE_CLIENT_ID = 'test-client.apps.googleusercontent.com';
delete process.env.TURNSTILE_SITE_KEY;
delete process.env.TURNSTILE_SECRET_KEY;

describe('Car Casino API (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    setupApp(app);
    await app.init();
    prisma = app.get(PrismaService);
  });

  afterAll(() => app.close());

  /** Новий користувач + agent, що тримає cookie сесії. */
  async function newPlayer() {
    const agent = request.agent(app.getHttpServer());
    const username = `t_${randomUUID().slice(0, 8)}`;
    await agent.post('/auth/register').send({ username, password: 'password123' }).expect(201);
    const me = await agent.get('/auth/me').expect(200);
    return { agent, username, userId: me.body.user.id as string };
  }

  const key = () => randomUUID();

  async function assertLedgerInvariant(userId: string) {
    const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
    const sum = await prisma.ledgerEntry.aggregate({ where: { userId }, _sum: { amount: true } });
    expect(user.balance).toBe(sum._sum.amount);
    expect(user.balance >= 0n).toBe(true);
  }

  it('/health — без БД, /health/db — з БД', async () => {
    await request(app.getHttpServer()).get('/health').expect(200, { status: 'ok' });
    await request(app.getHttpServer()).get('/health/db').expect(200, { status: 'ok', db: 'up' });
  });

  it('/slots/car/info', async () => {
    const res = await request(app.getHttpServer()).get('/slots/car/info').expect(200);
    expect(res.body.paylines).toHaveLength(20);
    expect(res.body.betOptions).toContain(100);
  });

  describe('auth', () => {
    it('реєстрація дає 10 000 фішок і сесію', async () => {
      const { agent } = await newPlayer();
      const me = await agent.get('/auth/me').expect(200);
      expect(me.body.wallet.balance).toBe(10_000);
    });

    it('дубль імені → 409, невірний пароль → 401, без cookie → 401', async () => {
      const { username } = await newPlayer();
      const server = app.getHttpServer();
      await request(server).post('/auth/register').send({ username, password: 'password123' }).expect(409);
      await request(server).post('/auth/login').send({ username, password: 'wrong-pass' }).expect(401);
      await request(server).get('/auth/me').expect(401);
    });

    it('повідомлення англійською за замовчуванням і українською з cookie lang=uk', async () => {
      const server = app.getHttpServer();
      const body = { username: 'nobody_here', password: 'wrong-pass-1' };
      const en = await request(server).post('/auth/login').send(body).expect(401);
      expect(en.body.message).toBe('Wrong username or password');
      const uk = await request(server).post('/auth/login').set('Cookie', 'lang=uk').send(body).expect(401);
      expect(uk.body.message).toBe('Невірне ім’я або пароль');
      const v = await request(server)
        .post('/auth/register')
        .set('Cookie', 'lang=uk')
        .send({ username: 'ab', password: 'password123' })
        .expect(400);
      expect(v.body.message).toContain('Ім’я має бути від 3 до 20 символів');
    });

    it('logout робить сесію недійсною', async () => {
      const { agent } = await newPlayer();
      await agent.post('/auth/logout').expect(200);
      await agent.get('/auth/me').expect(401);
    });

    it('валідація: короткий пароль і зайві поля відхиляються', async () => {
      const server = app.getHttpServer();
      await request(server).post('/auth/register').send({ username: 'abc', password: '1' }).expect(400);
      await request(server)
        .post('/auth/register')
        .send({ username: 'abcd', password: 'password123', balance: 1e9 })
        .expect(400);
    });
  });

  describe('google', () => {
    /** Підміняємо лише перевірку підпису Google; решта потоку — справжня. */
    function stubGoogle(payload: Record<string, unknown> | Error) {
      const client = (app.get(AuthService) as unknown as { googleClient: { verifyIdToken: unknown } }).googleClient;
      client.verifyIdToken = jest.fn(async ({ audience }: { audience: string }) => {
        expect(audience).toBe(process.env.GOOGLE_CLIENT_ID);
        if (payload instanceof Error) throw payload;
        return { getPayload: () => payload };
      });
    }
    const credential = 'x'.repeat(40);

    it('/auth/config віддає client id', async () => {
      const res = await request(app.getHttpServer()).get('/auth/config').expect(200);
      expect(res.body).toEqual({ googleClientId: process.env.GOOGLE_CLIENT_ID, turnstileSiteKey: null });
    });

    it('перший вхід створює акаунт з бонусом, повторний — входить у той самий', async () => {
      const sub = `g-${randomUUID()}`;
      stubGoogle({ sub, email: 'Racer@Example.com', email_verified: true, given_name: 'Racer' });
      const a = request.agent(app.getHttpServer());
      await a.post('/auth/google').send({ credential }).expect(200);
      const me = (await a.get('/auth/me').expect(200)).body;
      expect(me.user.username).toMatch(/^Racer_\d{4}$/);
      expect(me.wallet.balance).toBe(10_000);

      const b = request.agent(app.getHttpServer());
      await b.post('/auth/google').send({ credential }).expect(200);
      expect((await b.get('/auth/me')).body.user.id).toBe(me.user.id);

      const user = await prisma.user.findUniqueOrThrow({ where: { googleId: sub } });
      expect(user.passwordHash).toBeNull();
      expect(user.email).toBe('racer@example.com');

      // Google-акаунт не має пароля — вхід за паролем дає зрозумілу підказку
      const login = await request(app.getHttpServer())
        .post('/auth/login')
        .send({ username: me.user.username, password: 'password123' })
        .expect(401);
      expect(login.body.message).toContain('Google');
    });

    it('redirect-режим (мобільний): form POST → сесія і 303 у гру; підмінений CSRF → назад на вхід', async () => {
      stubGoogle({ sub: `g-${randomUUID()}`, email: 'm@example.com', email_verified: true, given_name: 'Mobile' });
      const ok = await request(app.getHttpServer())
        .post('/auth/google/redirect')
        .set('Cookie', 'g_csrf_token=abc123')
        .type('form')
        .send({ credential, g_csrf_token: 'abc123' })
        .expect(303);
      expect(ok.headers.location).toBe('/slots/car');
      expect(String(ok.headers['set-cookie'])).toMatch(/sid=.+HttpOnly/i);

      const bad = await request(app.getHttpServer())
        .post('/auth/google/redirect')
        .set('Cookie', 'g_csrf_token=abc123')
        .type('form')
        .send({ credential, g_csrf_token: 'evil' })
        .expect(303);
      expect(bad.headers.location).toBe('/login?error=google');
      expect(bad.headers['set-cookie']).toBeUndefined();
    });

    it('невалідний токен або непідтверджений email → 401', async () => {
      stubGoogle(new Error('bad signature'));
      await request(app.getHttpServer()).post('/auth/google').send({ credential }).expect(401);
      stubGoogle({ sub: 'g-unverified', email: 'a@b.c', email_verified: false });
      await request(app.getHttpServer()).post('/auth/google').send({ credential }).expect(401);
    });
  });

  describe('rate limiting', () => {
    it('шоста реєстрація за хвилину з одного IP → 429', async () => {
      process.env.THROTTLE_DISABLED = '0';
      try {
        const statuses: number[] = [];
        for (let i = 0; i < 6; i++) {
          const r = await request(app.getHttpServer())
            .post('/auth/register')
            .send({ username: `rl_${randomUUID().slice(0, 8)}`, password: 'password123' });
          statuses.push(r.status);
        }
        expect(statuses.slice(0, 5)).toEqual([201, 201, 201, 201, 201]);
        expect(statuses[5]).toBe(429);
      } finally {
        process.env.THROTTLE_DISABLED = '1';
      }
    });
  });

  describe('wallet', () => {
    it('щоденний бонус: один раз на 24 години', async () => {
      const { agent, userId } = await newPlayer();
      const first = await agent.post('/wallet/daily-bonus').expect(200);
      expect(first.body.balance).toBe(11_000);
      await agent.post('/wallet/daily-bonus').expect(400);
      await assertLedgerInvariant(userId);
    });
  });

  describe('spin', () => {
    it('ставка списується, виграш нараховується, ledger сходиться', async () => {
      const { agent, userId } = await newPlayer();
      const res = await agent.post('/slots/car/spin').send({ bet: 100, idempotencyKey: key() }).expect(200);
      expect(res.body.result.grid).toHaveLength(3);
      expect(res.body.fairness.serverSeed).toBeNull();
      expect(res.body.balance).toBe(10_000 - (res.body.freeSpin ? 0 : 100) + res.body.payout);
      await assertLedgerInvariant(userId);
    });

    it('недозволена ставка → 400', async () => {
      const { agent } = await newPlayer();
      await agent.post('/slots/car/spin').send({ bet: 15, idempotencyKey: key() }).expect(400);
    });

    it('idempotency: повтор з тим самим ключем не списує вдруге', async () => {
      const { agent, userId } = await newPlayer();
      const idempotencyKey = key();
      const a = await agent.post('/slots/car/spin').send({ bet: 100, idempotencyKey }).expect(200);
      const b = await agent.post('/slots/car/spin').send({ bet: 100, idempotencyKey }).expect(200);
      expect(b.body.replayed).toBe(true);
      expect(b.body.betId).toBe(a.body.betId);
      expect(await prisma.bet.count({ where: { userId } })).toBe(1);
      await agent.post('/slots/car/spin').send({ bet: 200, idempotencyKey }).expect(409);
    });

    it('паралельні оберти не дають балансу піти в мінус і не губляться', async () => {
      const { agent, userId } = await newPlayer();
      // 10 000 фішок / 1000 = максимум ~10 платних обертів (плюс виграші)
      const responses = await Promise.all(
        Array.from({ length: 30 }, () =>
          agent.post('/slots/car/spin').send({ bet: 1000, idempotencyKey: key() }),
        ),
      );
      const statuses = responses.map((r) => r.status);
      expect(statuses.every((s) => s === 200 || s === 400)).toBe(true);
      const ok = statuses.filter((s) => s === 200).length;
      expect(await prisma.bet.count({ where: { userId } })).toBe(ok);
      await assertLedgerInvariant(userId);
    });

    it('free spins: безкоштовні, зі ставкою, з якою їх виграно', async () => {
      const { agent, userId } = await newPlayer();
      await prisma.user.update({ where: { id: userId }, data: { freeSpins: 2, freeSpinBet: 200n } });
      const res = await agent.post('/slots/car/spin').send({ bet: 20, idempotencyKey: key() }).expect(200);
      expect(res.body.freeSpin).toBe(true);
      expect(res.body.bet).toBe(200);
      expect(res.body.freeSpins).toBe(1 + res.body.result.freeSpinsAwarded);
      const bets = await prisma.ledgerEntry.count({ where: { userId, type: 'BET' } });
      expect(bets).toBe(0);
    });
  });

  describe('provably fair', () => {
    it('після ротації serverSeed розкривається, і результат відтворюється', async () => {
      const { agent } = await newPlayer();
      const before = await agent.get('/fairness').expect(200);
      const spins = [];
      for (let i = 0; i < 3; i++) {
        spins.push((await agent.post('/slots/car/spin').send({ bet: 20, idempotencyKey: key() })).body);
      }
      const rotated = await agent.post('/fairness/rotate').send({ clientSeed: 'my-lucky-seed' }).expect(200);
      const { serverSeed, clientSeed } = rotated.body.revealed;

      expect(hashServerSeed(serverSeed)).toBe(before.body.serverSeedHash);
      expect(rotated.body.current.clientSeed).toBe('my-lucky-seed');

      for (const s of spins) {
        const replay = spin({ serverSeed, clientSeed, nonce: s.fairness.nonce, bet: s.bet, freeSpin: s.freeSpin });
        expect(replay.grid).toEqual(s.result.grid);
        expect(replay.totalWin).toBe(s.payout);
      }

      const history = await agent.get('/slots/car/history').expect(200);
      expect(history.body[0].fairness.serverSeed).toBe(serverSeed);
    });
  });
});
