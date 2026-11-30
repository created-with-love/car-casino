# Car Casino 🏎️

> **Demo / for fun.** Тільки віртуальні фішки: без реальних грошей, депозитів і виводу.

Пет-проєкт: онлайн-казино на **Next.js + NestJS + PostgreSQL**. Перша гра — **Nitro Reels**, автомобільний слот 5×3 з provably fair результатами.

## Структура

```
apps/web               Next.js 15 (App Router, Tailwind): лобі
apps/api               NestJS 11 + Prisma 7: /health, /slots/car/info; схема User / LedgerEntry / Bet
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

## Тести

```bash
pnpm --filter @car-casino/slot-engine test   # рушій: лінії, Wild/Scatter, RNG, RTP
pnpm --filter api test:e2e                   # API + БД (потрібен запущений Postgres)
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

- Auth, гаманець через ledger (`SELECT … FOR UPDATE`), `POST /slots/car/spin` з idempotency key.
- UI барабанів з анімацією, історія ставок, лідерборд.
- Dice, Crash (WebSocket).
