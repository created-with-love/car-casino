# Car Casino 🏎️

> **Demo / for fun.** Тільки віртуальні фішки: без реальних грошей, депозитів і виводу.

Пет-проєкт: онлайн-казино на **Next.js + NestJS + PostgreSQL**. Перша гра — **Nitro Reels**, автомобільний слот 5×3 з provably fair результатами.

## Структура

```
apps/web               Next.js 15 (App Router, Tailwind): лобі, вхід, гра з анімацією барабанів
apps/api               NestJS 11 + Prisma 7: auth, гаманець (ledger), provably fair, оберти
packages/slot-engine   чистий TS-рушій слота: конфіг, RNG, оцінка ліній, симулятор RTP
```

## Запуск

```bash
cp .env.example .env
docker compose up -d          # Postgres 17 на localhost:5433
pnpm install                  # також збирає slot-engine
pnpm --filter api db:migrate
pnpm dev                      # web: http://localhost:3000, api: http://localhost:3001
```

Відкрий http://localhost:3000, зареєструйся (отримаєш 10 000 фішок) і грай. Пробіл запускає оберт.

## API

Браузер звертається до `/api/*` на домені Next, а rewrite проксує запити на Nest. Тому cookie сесії first-party і CORS не потрібен.

| Метод | Шлях | Опис |
|---|---|---|
| POST | `/auth/register`, `/auth/login`, `/auth/logout` | сесія в httpOnly-cookie `sid`; у БД зберігається лише sha256 токена; пароль хешується через scrypt |
| GET | `/auth/me` | користувач і гаманець |
| GET | `/wallet`, `/wallet/ledger` | баланс, free spins, журнал операцій |
| POST | `/wallet/daily-bonus` | +1 000 фішок раз на 24 години |
| GET | `/fairness` | hash поточного server seed, client seed, nonce |
| POST | `/fairness/rotate` | розкриває server seed, створює нову пару (можна задати свій client seed) |
| GET | `/slots/car/info` | paytable, лінії, варіанти ставок |
| POST | `/slots/car/spin` | `{ bet, idempotencyKey }` |
| GET | `/slots/car/history` | останні оберти; server seed показується лише для розкритих пар |

### Як влаштований оберт

Усе відбувається в одній транзакції:

1. `SELECT … FOR UPDATE` на рядок користувача, тож паралельні оберти одного гравця виконуються по черзі.
2. Перевірка `idempotencyKey`: повторний запит повертає вже зіграний оберт і не списує ставку вдруге.
3. Береться активна seed-пара і `nonce`, рушій рахує результат, `nonce` збільшується.
4. У ledger пишуться записи `BET` (−ставка) і `WIN` (+виграш), разом з ними оновлюється кеш `User.balance`.
5. Free spins зберігаються на сервері: поки вони є, оберт безкоштовний і йде зі ставкою, з якою їх виграно.

Інваріанти захищені і в БД: `CHECK (balance >= 0)`, одна активна seed-пара на користувача (partial unique index), `UNIQUE (userId, idempotencyKey)`.

## Тести

```bash
pnpm --filter @car-casino/slot-engine test   # рушій: лінії, Wild/Scatter, RNG, RTP
pnpm --filter api test:e2e                   # API + БД: auth, ledger, idempotency, гонки, free spins, provably fair
pnpm simulate 4000000                        # симуляція RTP
```

## Nitro Reels

| Символ | 3 | 4 | 5 |
|---|---|---|---|
| 🔧 Гайковий ключ | 5 | 10 | 25 |
| 🛞 Колесо | 5 | 15 | 40 |
| ⛽ Каністра | 10 | 25 | 75 |
| 🚗 Хетчбек | 15 | 45 | 125 |
| 🚙 Позашляховик | 25 | 80 | 250 |
| 🏎️ Спорткар | 50 | 250 | 1000 |
| 🏁 Фініш (Wild) | 100 | 500 | 2500 |

Виплати вказано у множниках ставки на лінію. Ліній 20, тож ставка на лінію = загальна ставка / 20.

- **🏁 Wild** замінює будь-який символ, крім Scatter, і платить сам по собі, якщо так вигідніше.
- **🏆 Scatter** платить будь-де на екрані: 3 → ×2, 4 → ×10, 5 → ×50 від загальної ставки. Від 3 Scatter запускаються **10 free spins «Нітро»** з множником ×2, можливий ретригер.

### Математика (4 000 000 обертів)

| Метрика | Значення |
|---|---|
| RTP | **96.17%** (базова гра 89.15% + free spins 7.02%) |
| Hit frequency | 60.1% |
| Бонус «Нітро» | 1 на ~261 оберт |

### Provably fair

1. До оберту сервер публікує `sha256(serverSeed)`.
2. Гравець задає `clientSeed`, кожен оберт має свій `nonce`.
3. Позиції барабанів беруться з `HMAC-SHA256(serverSeed, "clientSeed:nonce:round")`. Без modulo bias, через rejection sampling.
4. Після ротації seed сервер розкриває `serverSeed`, і будь-хто може відтворити результат через `spin()` з `@car-casino/slot-engine`.

## Далі

- Лідерборд, rate limiting на auth і spin.
- Dice, Crash (WebSocket).
- Docker-образи й деплой.
