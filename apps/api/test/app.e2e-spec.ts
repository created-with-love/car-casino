import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { randomUUID } from 'node:crypto';
import { hashServerSeed, spin } from '@car-casino/slot-engine';
import { AppModule } from '../src/app.module';
import { setupApp } from '../src/setup-app';
import { PrismaService } from '../src/prisma/prisma.module';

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

  it('/health', () =>
    request(app.getHttpServer()).get('/health').expect(200, { status: 'ok', db: 'up' }));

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
