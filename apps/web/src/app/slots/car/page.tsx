"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BET_OPTIONS, CAR_SLOT, SYMBOL_INFO, buildGrid, type Grid } from "@car-casino/slot-engine/browser";
import { FairnessPanel } from "@/components/FairnessPanel";
import { Paytable } from "@/components/Paytable";
import { Reels, TOTAL_SPIN_MS } from "@/components/Reels";
import { api, ApiError, type HistoryItem, type SpinResponse } from "@/lib/api";
import { formatChips, useSession } from "@/lib/session";

// Детермінована стартова сітка (однакова на сервері й клієнті — без hydration mismatch).
const INITIAL_GRID: Grid = buildGrid(CAR_SLOT, [3, 11, 19, 7, 25]);

function winningCells(r: SpinResponse["result"]): Set<string> {
  const cells = new Set<string>();
  for (const w of r.lineWins) {
    CAR_SLOT.paylines[w.line].slice(0, w.count).forEach((row, reel) => cells.add(`${row},${reel}`));
  }
  if (r.scatterWin > 0 || r.freeSpinsAwarded > 0) {
    r.grid.forEach((row, ri) => row.forEach((s, reel) => s === "SCATTER" && cells.add(`${ri},${reel}`)));
  }
  return cells;
}

/** POST /spin з повтором при мережевій помилці — з тим самим idempotency key, тож без подвійного списання. */
async function postSpin(bet: number, idempotencyKey: string): Promise<SpinResponse> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await api<SpinResponse>("/slots/car/spin", { json: { bet, idempotencyKey } });
    } catch (e) {
      if (e instanceof ApiError || attempt >= 2) throw e;
      await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
    }
  }
}

export default function CarSlotPage() {
  const { me, loading, setWallet, refresh } = useSession();
  const [bet, setBet] = useState<number>(BET_OPTIONS[2]);
  const [grid, setGrid] = useState<Grid>(INITIAL_GRID);
  const [spinId, setSpinId] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [shown, setShown] = useState<SpinResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [nonce, setNonce] = useState<number | null>(null);
  const spinningRef = useRef(false);

  useEffect(() => {
    if (me) api<HistoryItem[]>("/slots/car/history").then(setHistory).catch(() => {});
  }, [me?.user.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const freeSpins = me?.wallet.freeSpins ?? 0;
  const effectiveBet = freeSpins > 0 ? me!.wallet.freeSpinBet : bet;
  const canAfford = freeSpins > 0 || (me?.wallet.balance ?? 0) >= bet;

  const doSpin = useCallback(async () => {
    if (!me || spinningRef.current) return;
    spinningRef.current = true;
    setSpinning(true);
    setError(null);
    setShown(null);
    if (freeSpins === 0) setWallet({ balance: me.wallet.balance - bet }); // оптимістично

    try {
      const res = await postSpin(bet, crypto.randomUUID());
      setGrid(res.result.grid);
      setSpinId((n) => n + 1);
      await new Promise((r) => setTimeout(r, TOTAL_SPIN_MS));
      setShown(res);
      setWallet({ balance: res.balance, freeSpins: res.freeSpins, freeSpinBet: res.freeSpinBet });
      setNonce(res.fairness.nonce + 1);
      setHistory((h) => [res, ...h].slice(0, 20));
    } catch (e) {
      await refresh(); // повертаємо реальний баланс
      if (e instanceof ApiError && e.status === 400 && e.message === "INSUFFICIENT_BALANCE") {
        setError("Недостатньо фішок. Забери щоденний бонус 🎁 або зменш ставку.");
      } else if (e instanceof ApiError && e.status === 401) {
        setError("Сесія завершилась, увійди знову.");
      } else {
        setError(e instanceof Error ? e.message : "Помилка");
      }
    } finally {
      spinningRef.current = false;
      setSpinning(false);
    }
  }, [me, bet, freeSpins, setWallet, refresh]);

  // Пробіл — оберт
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== "Space" || (e.target as HTMLElement).closest("input, textarea, button")) return;
      e.preventDefault();
      void doSpin();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [doSpin]);

  const winCells = useMemo(() => (shown ? winningCells(shown.result) : new Set<string>()), [shown]);

  if (!loading && !me) {
    return (
      <main className="mx-auto flex max-w-md flex-col items-center gap-4 px-4 py-24 text-center">
        <h1 className="text-2xl font-bold">Nitro Reels</h1>
        <p className="text-neutral-400">Щоб грати, потрібен акаунт. Після реєстрації отримаєш 10 000 фішок.</p>
        <Link href="/login" className="rounded-lg bg-amber-500 px-5 py-2 font-semibold text-black">
          Увійти / зареєструватися
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-8">
      <div className="flex items-baseline justify-between">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">🏎️ Nitro Reels</h1>
        <span className="text-xs text-neutral-500">5×3 · 20 ліній · RTP ≈ 96%</span>
      </div>

      {freeSpins > 0 && (
        <div className="rounded-xl border border-orange-500/40 bg-orange-500/10 px-4 py-2 text-sm text-orange-300">
          🔥 Нітро! Залишилось <b>{freeSpins}</b> free spins, ставка {formatChips(me!.wallet.freeSpinBet)}, усі
          виграші ×{CAR_SLOT.scatter.freeSpinMultiplier}.
        </div>
      )}

      <Reels grid={grid} spinId={spinId} winCells={winCells} />

      <div className="flex min-h-14 flex-col items-center justify-center text-center">
        {shown && shown.payout > 0 ? (
          <>
            <p className="text-3xl font-bold text-amber-400">+{formatChips(shown.payout)} 🪙</p>
            <p className="text-xs text-neutral-400">
              {shown.result.lineWins
                .map((w) => `лінія ${w.line + 1}: ${SYMBOL_INFO[w.symbol].emoji}×${w.count}`)
                .concat(shown.result.scatterCount >= 3 ? [`🏆×${shown.result.scatterCount}`] : [])
                .join(" · ")}
              {shown.result.freeSpinsAwarded > 0 && ` · +${shown.result.freeSpinsAwarded} free spins!`}
            </p>
          </>
        ) : shown ? (
          <p className="text-neutral-500">Без виграшу</p>
        ) : error ? (
          <p className="text-sm text-red-400">{error}</p>
        ) : null}
      </div>

      <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
        <div className="flex flex-wrap justify-center gap-1.5" role="radiogroup" aria-label="Ставка">
          {BET_OPTIONS.map((b) => (
            <button
              key={b}
              role="radio"
              aria-checked={bet === b}
              disabled={spinning || freeSpins > 0}
              onClick={() => setBet(b)}
              className={`rounded-lg px-3 py-1.5 font-mono text-sm disabled:opacity-40 ${
                bet === b ? "bg-white text-black" : "border border-white/15 hover:bg-white/10"
              }`}
            >
              {b}
            </button>
          ))}
        </div>
        <button
          onClick={doSpin}
          disabled={spinning || loading || !canAfford}
          className="h-14 w-full rounded-2xl bg-gradient-to-b from-amber-400 to-orange-600 px-10 text-lg font-bold text-black shadow-lg shadow-orange-900/40 transition active:scale-95 disabled:opacity-50 sm:w-auto"
        >
          {spinning ? "…" : freeSpins > 0 ? `FREE SPIN (${freeSpins})` : `SPIN · ${formatChips(effectiveBet)}`}
        </button>
      </div>
      <p className="-mt-3 text-center text-xs text-neutral-600">Пробіл — оберт</p>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
          <h2 className="mb-3 font-semibold">Таблиця виплат</h2>
          <Paytable />
        </section>
        <div className="flex flex-col gap-6">
          <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <h2 className="mb-3 font-semibold">Чесна гра (provably fair)</h2>
            {me && <FairnessPanel nonce={nonce} />}
          </section>
          <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <h2 className="mb-3 font-semibold">Останні оберти</h2>
            {history.length === 0 ? (
              <p className="text-sm text-neutral-500">Поки порожньо.</p>
            ) : (
              <ul className="flex flex-col divide-y divide-white/5 text-sm">
                {history.map((h) => (
                  <li key={h.betId} className="flex items-center gap-3 py-1.5 font-mono">
                    <span className="w-16 text-xs text-neutral-500">
                      {new Date(h.createdAt).toLocaleTimeString("uk-UA")}
                    </span>
                    <span className="w-20">{h.freeSpin ? <span className="text-orange-400">FREE</span> : `−${h.bet}`}</span>
                    <span className={h.payout > 0 ? "text-amber-400" : "text-neutral-600"}>
                      {h.payout > 0 ? `+${formatChips(h.payout)}` : "0"}
                    </span>
                    <span className="ml-auto text-xs text-neutral-600" title={h.fairness.serverSeedHash}>
                      nonce {h.fairness.nonce}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
