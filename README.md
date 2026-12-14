<div align="center">

# 🏁 Car Casino

**A for-fun online casino with virtual chips only. The first game is Nitro Reels, a car-themed 5×3 slot whose every spin is provably fair and whose chips live in a race-safe ledger.**

[**Live demo →**](https://car-casino.vercel.app) &nbsp;·&nbsp; [Architecture (UA)](./ARCHITECTURE.md)

[![CI](https://github.com/created-with-love/car-casino/actions/workflows/ci.yml/badge.svg)](https://github.com/created-with-love/car-casino/actions/workflows/ci.yml)
![Next.js](https://img.shields.io/badge/Next.js-15-000?logo=nextdotjs)
![React](https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white)
![NestJS](https://img.shields.io/badge/NestJS-11-e0234e?logo=nestjs&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-7-2d3748?logo=prisma)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-4169e1?logo=postgresql&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)

<img src="docs/screenshots/game.png" alt="Nitro Reels: a winning spin with three highlighted paylines" width="100%">

</div>

> **No real money.** Chips are free (a sign-up bonus and a daily bonus). They can't be bought, sold, withdrawn or exchanged for anything. This is a portfolio project about backend correctness, not a gambling product.

---

## About

Car Casino is a pnpm monorepo with a Next.js frontend, a NestJS API and PostgreSQL. The interesting part is not the slot itself but what it takes to run one *correctly*:

- **Money that can't be double-spent.** Every balance change is an append-only ledger entry, written in the same transaction that locks the player's row.
- **Results the player can verify.** Every spin is derived from a committed server seed, a player-chosen client seed and a nonce. Once the seed is rotated, any past spin can be replayed byte-for-byte.
- **A paytable that is actually tuned.** The RTP is measured by a Monte Carlo simulator and enforced by a test, not guessed.

The symbols are generic car parts and car types. No real brands are used.

## Features

- **Nitro Reels slot:** 5 reels × 3 rows, 20 paylines, 🏁 **Wild** (substitutes any symbol but the Scatter, and pays on its own), 🏆 **Scatter** (pays anywhere), and **10 "Nitro" free spins** at ×2 with retriggers.
- **Animated reels:**
  - each reel spins through its *real* strip with motion blur and a springy stop;
  - winning cells get a rotating neon ring, a glint and a glowing symbol, while the rest dims;
  - every winning line is drawn across the reels in turn, with its pay;
  - win celebrations scale with the multiplier: a floating "+N" → "Nice win!" with confetti → "Big win!" with a screen shake → "MEGA WIN!" with fireworks and a count-up, plus a fiery "NITRO!" when the bonus triggers;
  - everything respects `prefers-reduced-motion`.
- **Accounts:**
  - username + password;
  - **Sign in with Google**;
  - **Cloudflare Turnstile** bot check on sign-up and sign-in;
  - rate limits on auth and on spins.
- **Wallet:** 10,000 chips on sign-up, +1,000 daily bonus, and a full ledger history.
- **Fair play card:**
  - one plain-language line for players, with a "How it works" section that explains the commit–reveal idea in three steps;
  - inside it: the committed server-seed hash, the client seed and the next nonce;
  - "Rotate seed" reveals the old server seed, and the browser checks its SHA-256 against the hash it was shown before playing.
- **Bet history** with nonces, and a **paytable** rendered from the same config the engine uses.
- **Themes (skins):** 🏎️ *Cars* (Nitro Reels), 🎄 *Holidays* (Jingle Reels) and ⚠️ *Check Engine*, where the symbols are dashboard warning lights drawn as SVG (washer fluid → tire pressure → low fuel → battery → overheating → **Check Engine** ×1000, a hazard-light Wild and a warranty-card Scatter for "Warranty" free spins, on a night-dashboard background with revving gauges). A theme swaps the symbols (🎅 🦌 ⛄ 🧦 🔔 🍬, ❄️ Wild, 🎄 Scatter), names ("Snowfall" free spins), colors, background (a winter night with aurora, a garland, Santa's sleigh and falling snow) and win effects (snowflake confetti). The math is identical across themes: the server never sees the theme, so every spin stays verifiable. A new theme is one config object in [`theme-shared.ts`](./apps/web/src/lib/theme-shared.ts).
- **English and Ukrainian:** the whole UI and the API's messages; an EN/UA switch in the header (remembered in a cookie, English by default).
- **Night-race look:** a neon synthwave road, a city skyline and car silhouettes driving by, all in CSS/SVG. Mobile-first layout, audited at 320–1280 px in both languages.

| Free spins | Fair play |
|---|---|
| <img src="docs/screenshots/free-spins.png" alt="Nitro free spins banner during the bonus round" width="100%"> | <img src="docs/screenshots/fairness.png" alt="Rotated seed: the revealed server seed matches the committed hash" width="100%"> |

| Lobby | Mobile |
|---|---|
| <img src="docs/screenshots/lobby.png" alt="Lobby" width="100%"> | <img src="docs/screenshots/mobile-game.png" alt="Mobile game screen with a winning line" width="260"> |
| <img src="docs/screenshots/lobby-uk.png" alt="Lobby in Ukrainian" width="100%"> | <img src="docs/screenshots/mobile-lobby.png" alt="Mobile lobby" width="260"> |

| Holiday theme: lobby | Holiday theme: game |
|---|---|
| <img src="docs/screenshots/xmas-lobby.png" alt="Holiday theme lobby with snow, garland and Santa's sleigh" width="100%"> | <img src="docs/screenshots/xmas-game.png" alt="Jingle Reels: a winning line in the holiday theme" width="100%"> |

| Check Engine theme |
|---|
| <img src="docs/screenshots/dash-game.png" alt="Check Engine theme: dashboard warning lights on the reels and a winning line" width="100%"> |

## Architecture

```mermaid
flowchart LR
  B[Browser<br/>Next.js client] -- "/api/* same origin<br/>httpOnly session cookie" --> W[Next.js 15<br/>rewrite proxy]
  W --> A[NestJS 11 API]
  A -- "Prisma 7 + pg adapter<br/>SELECT … FOR UPDATE" --> D[(PostgreSQL 17)]
  A -- imports --> E[packages/slot-engine<br/>pure TypeScript]
  W -- "imports /browser entry<br/>(paytable, lines)" --> E
  B -. ID token .-> G[Google Identity]
  B -. widget token .-> T[Cloudflare Turnstile]
```

| Package | Responsibility |
|---|---|
| `packages/slot-engine` | Pure TypeScript, no framework dependencies: symbols, reel strips, paytable, paylines, HMAC RNG, line evaluation, `spin()`, the RTP simulator. A `/browser` entry exposes the config without `node:crypto`. |
| `apps/api` | NestJS 11: sessions, Google sign-in, Turnstile, throttling, the ledger wallet, seed pairs, spins and history. Prisma 7 on PostgreSQL. |
| `apps/web` | Next.js 15 App Router, React 19, Tailwind CSS 4: lobby, sign-in, the game screen. |

The spin sequence, data model and environment reference are in [ARCHITECTURE.md](./ARCHITECTURE.md) (Ukrainian).

## Engineering highlights

### A wallet that survives concurrency
- **Ledger first.** `LedgerEntry` rows (`SIGNUP_BONUS`, `DAILY_BONUS`, `BET`, `WIN`) are the source of truth. `User.balance` is a cache, updated only inside the same transaction, and each entry stores `balanceAfter` for auditing.
- **Row lock per player.** Every spin starts with `SELECT … FOR UPDATE` on the player's row, so parallel requests from the same player are serialized instead of racing on a read-modify-write.
- **Invariants in the database, not just in code:**
  - `CHECK (balance >= 0)`;
  - `CHECK ("freeSpins" >= 0)`;
  - `UNIQUE (userId, idempotencyKey)`;
  - a partial unique index allowing only one active seed pair per player.
- **Tested under load.** An e2e test fires 30 concurrent 1,000-chip spins at a 10,000-chip balance. Every response is either 200 or `INSUFFICIENT_BALANCE`, no spin is lost, and afterwards `SUM(ledger) = balance` exactly.

### Idempotent spins
- **One key per spin.** The client sends an `idempotencyKey` with each spin.
- **Safe retries.** A retry with the same key, for example after a network drop, returns the original result instead of charging twice. The client retries network errors automatically with the same key.
- **Misuse is rejected.** Reusing a key with a different bet returns `409`.

### Provably fair, end to end
1. **Commit.** Each player has a server seed whose SHA-256 is shown *before* any spin.
2. **Derive.** Reel stops come from `HMAC-SHA256(serverSeed, "clientSeed:nonce:round")`. Rejection sampling removes modulo bias, and a test checks the distribution is uniform.
3. **Reveal.** Rotating the seed reveals the old server seed. The browser checks its hash via WebCrypto, and history then shows the seed for those spins.
4. **Replay.** An e2e test replays every spin of a revealed seed through `spin()` and gets identical grids and payouts.

### Math you can check
The simulator plays free-spin chains and retriggers exactly like the server. Results over 4,000,000 spins:

| Metric | Value |
|---|---|
| **RTP** | **96.17%** (base game 89.15% + free spins 7.02%) |
| Hit frequency | 60.1% |
| "Nitro" bonus | 1 in ~261 spins |
| Biggest round in the run | ×284 total bet |

A unit test runs 500,000 spins on a fixed seed and fails if the RTP drifts out of range. Retuning the paytable can't silently break the math.

### Security
- **Sessions:**
  - opaque random tokens in an `httpOnly`, `SameSite=Lax` cookie (`Secure` in production);
  - only their SHA-256 is stored, so a database dump can't be replayed as sessions;
  - logout deletes the session.
- **Passwords:**
  - `scrypt` from `node:crypto`, with a per-user salt and parameters stored in the hash;
  - constant-time comparison;
  - unknown usernames still run a dummy hash, so response timing doesn't reveal which names exist.
- **Google sign-in:**
  - the API verifies the ID token's signature and audience with `google-auth-library` and requires a verified email;
  - new accounts get a sanitized username;
  - password login on a Google-only account gets a clear hint.
- **Bot and abuse protection:**
  - Cloudflare Turnstile tokens are verified server-side and are single-use, so the widget is re-rendered after each failed attempt;
  - per-IP rate limits: 5 sign-ups/min, 10 logins/min, 120 spins/min, 300 requests/min overall;
  - `trust proxy` is configured, so the real client IP is used behind the Next.js proxy.
- **Strict validation:** `ValidationPipe` with `whitelist` + `forbidNonWhitelisted`. Bets must be one of the allowed amounts, and unknown fields like `balance` are rejected.
- **First-party proxy:** the browser only talks to its own origin, so no CORS credentials are exposed.

## Testing

| Layer | Tooling | What is covered |
|---|---|---|
| Slot engine (17) | Vitest | Line evaluation, Wild substitution and Wild-only lines, Scatter pays and free spins, multiple winning lines, seed hashing, determinism, uniform stop distribution, bet validation, the free-spin multiplier, the RTP bound |
| API unit (7) | Jest | Turnstile verification (disabled, missing token, accepted, rejected, Cloudflare unreachable), Google username sanitizing |
| API e2e (18) | Jest + Supertest on real PostgreSQL | Sign-up, login and logout; validation; localized messages (EN default, UA via cookie); daily bonus cooldown; spins and ledger invariant; idempotency; 30 concurrent spins; free spins; seed rotation and replay; Google sign-in (create, re-login, invalid token, unverified email); rate limiting (`429`) |

```bash
pnpm --filter @car-casino/slot-engine test
pnpm --filter api test        # unit
pnpm e2e                      # API e2e, needs PostgreSQL
pnpm simulate 4000000         # RTP simulation
```

All of it runs in [GitHub Actions](./.github/workflows/ci.yml) on every push and pull request, with the e2e job against a PostgreSQL service container. Dependabot keeps dependencies up to date.

## Getting started

**Requirements:** Node 22+, pnpm, Docker (or any PostgreSQL).

```bash
cp .env.example .env
docker compose up -d                  # PostgreSQL 17 on localhost:5433
pnpm install                          # also builds packages/slot-engine
pnpm --filter api exec prisma migrate deploy
pnpm dev                              # web :3000 · api :3001
```

Open http://localhost:3000, sign up and play.

Google sign-in and Turnstile are optional: without keys the button and the widget simply don't appear. To try Turnstile locally, use Cloudflare's always-pass test keys listed in [`.env.example`](./.env.example).

## Deployment

Everything runs on free tiers, the same way as my other project, [Arkana](https://github.com/created-with-love/tarot-app):

| Piece | Host | Notes |
|---|---|---|
| Frontend | Vercel (Hobby) | Root directory `apps/web`; `API_URL` points to the API |
| API | Render (free) | Blueprint in [`render.yaml`](./render.yaml); migrations run during the build |
| Database | Neon (free) | Frankfurt region, next to Render; use the **direct** (non-pooled) connection string |
| Cold starts | — | No keep-alive (it used up Render's free hours). Pages ping `/api/health` on load; if it is slow, a full-screen loader says the server is waking up and counts the seconds, disappears as soon as the API answers, and gives up with "Try again" after 3 minutes. `/api/health` doesn't touch the database, so Neon still scales to zero; `/api/health/db` checks the DB on demand |

The web app sends a strict Content-Security-Policy that allows only Google Identity and Cloudflare Turnstile, plus HSTS, `frame-ancestors 'none'` and `noindex`.

## API

| Method | Path | |
|---|---|---|
| GET | `/auth/config` | public sign-in settings (Google client id, Turnstile site key) |
| POST | `/auth/register` · `/auth/login` | `{ username, password, captcha? }` |
| POST | `/auth/google` | `{ credential }`: a Google ID token |
| POST | `/auth/logout` | |
| GET | `/auth/me` | user + wallet |
| GET | `/wallet` · `/wallet/ledger` | balance, free spins, ledger |
| POST | `/wallet/daily-bonus` | +1,000 chips every 24 h |
| GET | `/fairness` | committed seed hash, client seed, nonce |
| POST | `/fairness/rotate` | `{ clientSeed? }`: reveal and start a new pair |
| GET | `/slots/car/info` | paytable, paylines, bet options |
| POST | `/slots/car/spin` | `{ bet, idempotencyKey }` |
| GET | `/slots/car/history` | recent spins with fairness data |

## Project structure

```
packages/slot-engine/
  src/            symbols · config (strips, paytable, lines) · rng · evaluate · spin · browser entry
  scripts/        simulate.ts: Monte Carlo RTP
apps/api/
  src/auth/       sessions, scrypt, Google, Turnstile
  src/wallet/     ledger, bonuses
  src/fairness/   seed pairs, rotation
  src/slots/      spin transaction, history
  prisma/         schema + migrations (incl. CHECK constraints)
apps/web/
  src/app/        lobby · login · slots/car
  src/components/ Reels · Paytable · FairnessPanel · auth/
```

## Roadmap

- [ ] Leaderboard (biggest win, most spins)
- [ ] Sound effects (with a mute toggle)

## License

[MIT](./LICENSE)
