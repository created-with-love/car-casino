import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';

describe('App (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterEach(() => app.close());

  it('/health (GET) — БД доступна', () =>
    request(app.getHttpServer()).get('/health').expect(200, { status: 'ok', db: 'up' }));

  it('/slots/car/info (GET)', async () => {
    const res = await request(app.getHttpServer()).get('/slots/car/info').expect(200);
    expect(res.body.reels).toBe(5);
    expect(res.body.paylines).toHaveLength(20);
  });
});
