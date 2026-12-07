# CLAUDE.md

@AGENTS.md

The import above is the source of truth for the stack, commands, invariants and patterns.
This file adds how to work in this repo: the working loop and the skills.

## Working loop

1. **Understand before editing.** Read the service, its tests and the relevant `ARCHITECTURE.md` section. Follow the existing pattern; don't add a second one.
2. **Plan anything that touches money, fairness or the schema** as a short list: files, invariants at risk (AGENTS.md → Invariants), tests that prove them.
3. **Smallest correct diff.** No drive-by refactors in a fix. Mention nearby problems instead of silently fixing them.
4. **Prove it.** Run the checks from AGENTS.md → Commands. Money/fairness: the e2e suite plus the ledger invariant. Math: the simulator. UI: desktop and mobile width.
5. **Report honestly.** What changed, how it was verified, what wasn't verified.

Ground rules:
- Postgres for this repo runs on **5433** (docker compose). Don't touch other projects' databases.
- Never kill or restart a dev server you didn't start; use other ports for your own.
- Never read or print `.env` values. No `prisma migrate reset` outside a local database.

## Skills

Each skill has a **trigger** (when to use it), **steps** and a **done when** list.

### `slot-math-change`

**Trigger:** a change to symbols, reel strips, the paytable, paylines, Scatter or free-spin rules, or a new theme that changes weights.

1. Edit only `packages/slot-engine/src/config.ts` / `symbols.ts`. Visual themes must not change math — map them onto the same symbols.
2. `pnpm simulate 4000000` → RTP, hit frequency, bonus frequency, biggest win. Target RTP ≈ 96%.
3. Update the RTP bound test if the target moved on purpose, and the README "Math you can check" table.
4. Remember invariant 5: old revealed seeds must still replay. If outcomes for the same inputs change, introduce a game version (`game` on `Bet`) instead of editing in place.

**Done when:** engine tests pass, the simulation numbers are in the PR description, and the e2e replay test is green.

### `money-flow`

**Trigger:** any new way chips move: a bonus, a new game, a refund, an admin grant.

1. Add a `LedgerType` value (migration).
2. Service method: `prisma.$transaction(async (tx) => { const user = await lockUser(tx, userId); … await this.wallet.post(tx, userId, user.balance, amount, LedgerType.X) })`.
3. If the client can retry it, make it idempotent: a unique key in the DB plus a replay of the stored result.
4. Throw a stable code for expected failures (`INSUFFICIENT_BALANCE` style) and handle it in the web by code.
5. e2e: the happy path, an insufficient balance, concurrent requests (`Promise.all`) and `SUM(ledger) = balance` at the end.

**Done when:** the concurrency test passes repeatedly and no path changes `User.balance` except `WalletService.post`.

### `add-api-endpoint`

**Trigger:** a new route.

1. DTO in `<feature>.dto.ts` with `class-validator`; allowed values come from the engine (`BET_OPTIONS`) rather than being repeated.
2. Service method with the logic; controller with `@UseGuards(AuthGuard)` (unless truly public), `@CurrentUser()` and `@Throttle` if it's abusable.
3. Convert `bigint` → `number` only in the response shape.
4. Response type in `apps/web/src/lib/api.ts`; call through `api<T>()`.
5. e2e test in `apps/api/test/app.e2e-spec.ts`, including the unauthenticated `401`.

### `prisma-migration`

**Trigger:** a change to `schema.prisma`.

1. `pnpm --filter api exec prisma migrate dev --name <snake_case_what>`.
2. Read the SQL. Add `CHECK` constraints and partial unique indexes by hand — Prisma won't generate them.
3. Columns on populated tables: nullable or defaulted first, backfill, tighten later.
4. Update `ARCHITECTURE.md §4` (data model).

**Done when:** `prisma migrate deploy` applies on a fresh DB (CI) and the e2e suite passes.

### `fairness-audit`

**Trigger:** a question like "is this spin fair?", or any change in `rng.ts`, `spin.ts` or `FairnessService`.

1. Take a revealed seed pair: `serverSeed`, `clientSeed`, nonce range.
2. Check `sha256(serverSeed)` equals the hash shown before play.
3. Replay each bet through `spin()` from the engine and compare the grid and payout with the `Bet` row.
4. Any mismatch is a release blocker.

### `review-pr`

**Trigger:** asked to review a branch or PR.

Report findings ranked by severity, each with a concrete failure scenario:
1. Money: lock taken? only `WalletService.post`? idempotent? the DB constraint still covers it?
2. Fairness: deterministic, no hidden inputs, old replays intact.
3. Auth and limits: guard present, `@Throttle` on abusable routes, nothing secret logged.
4. Tests: the e2e covers concurrency and the ledger invariant for money changes.
5. Then naming and style — briefly.

### `ship`

**Trigger:** work is ready.

1. All checks from AGENTS.md → Commands are green.
2. Branch, commit (imperative subject, the why in the body), push, `gh pr create` with: summary, how it was verified (simulation numbers for math), what wasn't verified.
3. Watch CI with `gh pr checks`. Never merge — the owner merges.
