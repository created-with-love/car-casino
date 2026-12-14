# Архітектура Car Casino

## 1. Огляд

pnpm-монорепо з трьох пакетів:

```
packages/slot-engine   чистий TypeScript: математика слота, RNG, симулятор
apps/api               NestJS 11 + Prisma 7 + PostgreSQL
apps/web               Next.js 15 (App Router) + Tailwind 4
```

Браузер ходить лише на свій origin: `/api/*` → rewrite Next.js → Nest. Тому cookie сесії first-party, а CORS не потрібен.

## 2. Рушій слота (`packages/slot-engine`)

| Файл | Що робить |
|---|---|
| `symbols.ts` | 8 символів, emoji та підписи |
| `config.ts` | reel strips (будуються з кількостей і рівномірно розподіляються), paytable, 20 ліній, Scatter і free spins, `BET_OPTIONS` |
| `rng.ts` | `hashServerSeed` (SHA-256), `deriveStops`: HMAC-SHA256 → uint32 → rejection sampling |
| `evaluate.ts` | `buildGrid`, `evaluate`: лінії зліва направо, Wild, Scatter |
| `spin.ts` | `spin({serverSeed, clientSeed, nonce, bet, freeSpin})`: детермінована чиста функція |
| `browser.ts` | вхід без `node:crypto` для фронтенду |
| `scripts/simulate.ts` | Монте-Карло: RTP, hit frequency, частота бонусу, внесок символів |

Правила:
- ставка ділиться на 20 ліній;
- Wild замінює все, крім Scatter, а серія самих Wild платить як Wild, якщо це вигідніше;
- Scatter платить ×2/×10/×50 від загальної ставки;
- 3+ Scatter дають 10 free spins з множником ×2, можливий ретригер.

## 3. API (`apps/api`)

| Модуль | Відповідальність |
|---|---|
| `auth` | реєстрація та вхід (scrypt), Google ID token, Turnstile, сесії, `AuthGuard` |
| `wallet` | `WalletService.post()`: єдиний спосіб змінити баланс; бонуси; ledger |
| `fairness` | seed-пари: створення, активна пара, ротація з розкриттям |
| `slots` | транзакція оберту, історія, публічна інформація про слот |
| `common` | `lockUser` (`SELECT … FOR UPDATE`), crypto-хелпери, константи |

Глобально налаштовані:
- `ThrottlerGuard`: 300 запитів/хв з IP. Окремі ліміти: реєстрація 5/хв, вхід і Google 10/хв, spin 120/хв.
- `ValidationPipe` з `whitelist` і `forbidNonWhitelisted`.
- `cookie-parser`.
- `trust proxy`.

### Транзакція оберту

```mermaid
sequenceDiagram
  participant C as Клієнт
  participant A as SlotsService
  participant DB as PostgreSQL
  C->>A: POST /slots/car/spin {bet, idempotencyKey}
  A->>DB: BEGIN; SELECT … FROM "User" WHERE id=$1 FOR UPDATE
  A->>DB: Bet за (userId, idempotencyKey)?
  alt уже є
    A-->>C: той самий результат (replayed: true)
  else новий
    A->>DB: активна SeedPair (serverSeed, clientSeed, nonce)
    A->>A: spin() → grid, виграші, free spins
    A->>DB: nonce++, INSERT Bet
    A->>DB: INSERT LedgerEntry BET (−ставка), якщо не free spin
    A->>DB: INSERT LedgerEntry WIN (+виграш), якщо > 0
    A->>DB: UPDATE User balance, freeSpins, freeSpinBet; COMMIT
    A-->>C: результат + баланс + fairness
  end
```

Якщо на балансі не вистачає фішок, сервіс відповідає `INSUFFICIENT_BALANCE`. Якщо перевірку в коді щось обійде, `CHECK (balance >= 0)` у БД однаково відкотить транзакцію.

## 4. Модель даних

| Таблиця | Ключові поля |
|---|---|
| `User` | `username` (unique), `passwordHash?`, `googleId?` (unique), `email?`, `balance`, `freeSpins`, `freeSpinBet`, `lastDailyBonusAt` |
| `Session` | `tokenHash` (sha256 токена з cookie), `expiresAt` |
| `SeedPair` | `serverSeed`, `serverSeedHash`, `clientSeed`, `nonce`, `active`, `revealedAt` |
| `LedgerEntry` | `amount` (±), `balanceAfter`, `type`, `betId?` |
| `Bet` | `amount`, `freeSpin`, `payout`, `seedPairId`, `nonce`, `result` (JSON), `idempotencyKey` |

Обмеження в міграціях:
- `CHECK (balance >= 0)`;
- `CHECK ("freeSpins" >= 0)`;
- `UNIQUE (userId, idempotencyKey)`;
- partial unique index `SeedPair(userId) WHERE active`.

Інваріант: `SUM(LedgerEntry.amount) = User.balance` для кожного користувача. Його перевіряють e2e-тести.

## 5. Provably fair

1. Під час реєстрації створюється пара: випадковий `serverSeed` (32 байти), гравець бачить лише його SHA-256.
2. Оберт n використовує `HMAC-SHA256(serverSeed, "clientSeed:n:round")`, а `nonce` після кожного оберту збільшується.
3. `POST /fairness/rotate` деактивує пару, розкриває `serverSeed` і створює нову. Гравець може задати свій `clientSeed`.
4. Фронтенд перевіряє hash через WebCrypto. Історія для розкритих пар повертає `serverSeed`, і будь-який оберт відтворюється функцією `spin()`.

## 6. Змінні середовища

| Змінна | Де | Опис |
|---|---|---|
| `DATABASE_URL` | api | PostgreSQL |
| `PORT` | api | за замовчуванням 3001 |
| `TRUST_PROXY` | api | `loopback` локально, `true` на Render (браузер → Vercel → проксі Render → API) |
| `WEB_ORIGIN` | api | CORS для прямих запитів |
| `GOOGLE_CLIENT_ID` | api | OAuth Client ID; порожньо — Google-вхід вимкнено |
| `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | api | Cloudflare Turnstile; порожньо — вимкнено |
| `THROTTLE_DISABLED` | api | `1` вимикає rate limiting (лише для тестів) |
| `API_URL` | web | куди проксувати `/api/*` |

Усі змінні читаються з кореневого `.env` (див. `.env.example`).

## 7. Налаштування Google та Turnstile

**Google:**
1. У Google Cloud Console → APIs & Services → Credentials створи OAuth Client ID типу *Web application*.
2. В Authorized JavaScript origins додай `http://localhost:3000` і прод-домен.
3. Client ID впиши в `GOOGLE_CLIENT_ID`.

**Turnstile:**
1. У Cloudflare Dashboard → Turnstile додай сайт (`localhost` і прод-домен).
2. Ключі впиши в `TURNSTILE_SITE_KEY` і `TURNSTILE_SECRET_KEY`.
3. Для локальної перевірки підходять тестові ключі з `.env.example`.

## 8. Деплой

| Частина | Хостинг | Налаштування |
|---|---|---|
| БД | Neon, регіон Frankfurt | direct connection string → `DATABASE_URL` на Render |
| API | Render, Blueprint `render.yaml` | білд ставить залежності, збирає slot-engine та API, накочує міграції |
| Web | Vercel, Root Directory `apps/web` | `API_URL=https://<api>.onrender.com` |
| Холодний старт | — | keep-alive немає (вичерпував безкоштовні години Render); лоадер пробудження пояснює 30–60 с |

Keep-alive вимкнено: API засинає після 15 хв без запитів. `ServerWake` у кореневому layout пінгує `/api/health` при
відкритті сторінки (і коли вкладка повертається після 10+ хв). Відповіді немає за 1,5 с — повноекранний лоадер
«Прогріваємо двигун сервера… N с» з поясненням; зникає, щойно API відповів, а через 3 хв зупиняється з повідомленням і
кнопкою «Спробувати ще раз». `/health` не звертається до БД, тож Neon і далі засинає; `/health/db` перевіряє БД вручну.
