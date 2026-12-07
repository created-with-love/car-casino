# AGENTS.md

Guidance for AI coding agents (Claude Code, Codex, Cursor, Copilot…) and for humans who want the short version.
`ARCHITECTURE.md` explains *how the system works*; this file explains *how to change it without breaking it*.

## Snapshot

**Car Casino** — a car-themed slot machine on virtual chips (no real money), provably fair. Public portfolio repo.

| | |
|---|---|
| Monorepo | pnpm workspaces, Node ≥ 22 |
| `packages/slot-engine` | Pure TypeScript: reel math, RNG, evaluation, simulator. No I/O. Vitest |
| `apps/api` | NestJS 11 · Prisma 7 · PostgreSQL 17 · Jest + Supertest |
| `apps/web` | Next.js 15 App Router · React 19 · Tailwind 4 |
| Deploy | web → Vercel, api → Render (`render.yaml`). Browser → `/api/*` rewrite → Nest |

## Commands

```bash
cp .env.example .env && docker compose up -d   # Postgres on localhost:5433
pnpm install                                    # also builds packages/slot-engine
pnpm --filter api exec prisma migrate deploy
pnpm dev                                        # web :3000 · api :3001

pnpm --filter @car-casino/slot-engine test      # engine tests incl. the RTP bound
pnpm --filter api exec tsc --noEmit -p tsconfig.json
pnpm --filter api test                          # unit
pnpm e2e                                        # API e2e against real Postgres
pnpm --filter web lint
pnpm --filter web build
pnpm simulate 4000000                           # Monte Carlo RTP report
```

CI (`.github/workflows/ci.yml`) runs exactly these. **A change is done only when all of them pass locally.**
Note: `pnpm --filter api lint` runs ESLint **with `--fix`** — it rewrites files.

## Map

```
packages/slot-engine/src/
  symbols.ts, config.ts      symbols, reel strips, paytable, paylines, BET_OPTIONS
  rng.ts                     hashServerSeed, deriveStops (HMAC-SHA256 + rejection sampling)
  evaluate.ts, spin.ts       buildGrid, evaluate, spin() — deterministic, pure
  browser.ts                 entry without node:crypto for the web
apps/api/src/
  main.ts, setup-app.ts      setupApp() is shared by main.ts and e2e — global pipes/middleware go there
  env.ts                     loads the root .env (prod env vars win)
  auth/ wallet/ fairness/ slots/ health/   feature folders
  common/                    tx.ts (Tx, lockUser), crypto.ts, constants.ts, i18n.ts
  prisma/                    PrismaModule / PrismaService
apps/web/src/
  app/                       /, /login, /slots/car
  components/                Reels, Paytable, FairnessPanel, WinFx, backgrounds, auth/
  lib/                       api.ts (fetch + types), session.tsx, i18n, theme, toast
```

## Invariants — never break these

1. **The ledger is the source of truth.** `LedgerEntry` rows are append-only; `User.balance` is a cache. Balance changes **only** through `WalletService.post(tx, …)`, which writes the entry with `balanceAfter` and updates the cache in the same transaction. Invariant: `SUM(ledger.amount) = User.balance` for every user.
2. **Lock before money.** Every operation that reads and changes a balance, free spins or a nonce starts with `lockUser(tx, userId)` (`SELECT … FOR UPDATE`) inside `prisma.$transaction`. No read-modify-write outside that lock.
3. **Constraints live in the database too:** `CHECK (balance >= 0)`, `CHECK ("freeSpins" >= 0)`, `UNIQUE (userId, idempotencyKey)`, one active `SeedPair` per user (partial unique index). Code checks are for nice errors; the DB is the last line of defense. Prisma can't express `CHECK` — add it in migration SQL.
4. **Spins are idempotent.** Same `idempotencyKey` → the original result (`replayed: true`), never a second charge. Same key with a different bet → `409`.
5. **Provably fair is a contract.** The result is a pure function of `(serverSeed, clientSeed, nonce, bet, freeSpin)`. The server seed hash is shown before play, the seed is revealed on rotation, and any revealed spin must replay identically. Never use `Math.random`, wall-clock time or DB order in the outcome. Changing reel strips, paytable or RNG derivation changes old replays — that needs a game version, not an in-place edit.
6. **The math is pinned.** The engine test fails if RTP drifts out of range. Retune with `pnpm simulate`, then update the README table.
7. **Money is `BigInt`** in the DB and inside the API; it's converted with `Number()` only at the HTTP boundary (chip amounts are far below 2^53).
8. **Sessions are opaque tokens**; only their SHA-256 is stored. Never log a token, cookie, password or seed that hasn't been revealed.
9. **The browser talks only to its own origin** (`/api/*` rewrite) — first-party cookies, no CORS credentials.

## Backend patterns (NestJS)

- **Feature folders**: `<feature>.controller.ts`, `<feature>.service.ts`, `<feature>.dto.ts`, tests as `*.spec.ts` next to the code, e2e in `apps/api/test/`.
- **Thin controllers**: DTO in, one service call, response out. Rules, transactions and error codes live in services.
- **Transactions compose through `Tx`**: helpers take `tx` as the first argument (`WalletService.post`, `FairnessService.activeForUpdate`) so one `$transaction` covers the whole operation.
- **Errors**: domain failures are stable machine codes the web can branch on (`INSUFFICIENT_BALANCE`, `DAILY_BONUS_NOT_READY` + payload). Human messages are localized with `tr(uk, en)` (`common/i18n.ts`, language from the `lang` cookie, English default).
- **Validation**: `class-validator` DTOs; global `ValidationPipe` with `whitelist` + `forbidNonWhitelisted` (set in `setupApp`). Bets must be one of `BET_OPTIONS`.
- **Rate limits**: global `ThrottlerGuard` (300/min per IP) plus `@Throttle` on sign-up, login and spin. `THROTTLE_DISABLED=1` exists for e2e only.
- **Auth**: `@UseGuards(AuthGuard)` per controller/route + `@CurrentUser()`. Any new authenticated route must have the guard — there is no global one.
- **Engine stays pure**: the API orchestrates (locks, seeds, ledger); `@car-casino/slot-engine` only computes. Never import Nest or Prisma into the engine.

**Direction for new code.** The API predates the module split used in sibling projects: one `AppModule` registers every provider, and env vars are read from `process.env`. When adding a sizable feature, give it its own `*.module.ts` and validate new env vars at boot rather than extending the flat list.

## Frontend patterns (Next.js)

- **Server Components by default**; `"use client"` only for state, effects and browser APIs (reels, session, toasts).
- **One fetch wrapper**: `lib/api.ts` → `api<T>(path, { json })` throws `ApiError(status, message, body)`. Branch on error **codes**, not on English text.
- **Session** state lives in `lib/session.tsx` (`useSession`): after a spin, update the wallet from the response (`setWallet`) instead of refetching.
- **The engine is shared**: the UI imports `@car-casino/slot-engine/browser` for symbols, the paytable and `buildGrid` — never duplicate game constants in the web app.
- **Spin UX**: generate the `idempotencyKey` once per spin and reuse it for network retries. Disable the button while a spin is in flight. Animations must respect `prefers-reduced-motion`.
- **Security headers / CSP** live in `next.config.ts`; a new third-party script or frame must be added there explicitly.
- Web code style: double quotes (Next defaults); API and engine: single quotes (Prettier config).

## Data (Prisma + PostgreSQL)

- Schema: `apps/api/prisma/schema.prisma`; generated client in `src/generated/prisma` (gitignored).
- Every schema change is a migration; review the SQL and add `CHECK`s / partial indexes by hand where needed. Never edit an applied migration.
- Index by access pattern (`userId, createdAt` for history and ledger).

## Testing

- **Engine (Vitest)**: every rule of the game has a test: lines, Wild, Scatter, free spins, multiplier, uniform stops, determinism, RTP bound.
- **API e2e (Jest + Supertest, real Postgres)** is the main safety net: ledger invariant after each scenario, idempotency, 30 concurrent spins, seed rotation + full replay, Google sign-in, rate limits. Money or fairness changes need an e2e test.
- **API unit (Jest)** for isolated services (Turnstile, username sanitizing).
- Tests describe behaviour (`'concurrent spins never overdraw'`), not implementation.

## Code style

- TypeScript strict; no `any` (use `unknown` and narrow). Explicit `bigint` for money.
- Comments explain **why**. Existing comments and docs are in Ukrainian; keep a file's language consistent. User-facing text goes through `tr`.
- Small named functions; no dead or commented-out code.

## Git & PRs

- Branch from `main` (`feat/…`, `fix/…`, `refactor/…`), open a PR, CI must be green. **Agents never merge and never push to `main`.**
- Commit subject in the imperative and specific (`Check Engine theme: dashboard warning lights as slot symbols`); the body explains why.
- Never commit `.env` or keys.

## Playbooks

Step-by-step workflows (change the math, add a money flow, add an endpoint, migrations, review) are in [`CLAUDE.md`](./CLAUDE.md#skills). They are plain Markdown and apply to any agent.
