"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BET_OPTIONS, CAR_SLOT, buildGrid, type Grid } from "@car-casino/slot-engine/browser";
import { FairPlayCard } from "@/components/FairnessPanel";
import { Paytable } from "@/components/Paytable";
import { Reels, TOTAL_SPIN_MS, type ReelsWin } from "@/components/Reels";
import { WinFx } from "@/components/WinFx";
import { api, ApiError, type HistoryItem, type SpinResponse } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { useTheme } from "@/lib/theme";
import { formatChips, useSession } from "@/lib/session";

// Детермінована стартова сітка (однакова на сервері й клієнті — без hydration mismatch).
const INITIAL_GRID: Grid = buildGrid(CAR_SLOT, [3, 11, 19, 7, 25]);

function reelsWin(r: SpinResponse["result"]): ReelsWin | null {
  const scatterCells: string[] = [];
  if (r.scatterWin > 0 || r.freeSpinsAwarded > 0) {
    r.grid.forEach((row, ri) => row.forEach((s, reel) => s === "SCATTER" && scatterCells.push(`${ri},${reel}`)));
  }
  if (r.lineWins.length === 0 && scatterCells.length === 0) return null;
  return { lines: r.lineWins, scatterCells };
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
  const { tr, loc, lang } = useI18n();
  const { cfg } = useTheme();
  const bonusName = lang === "uk" ? cfg.bonusName.uk : cfg.bonusName.en;
  const [bet, setBet] = useState<number>(BET_OPTIONS[2]);
  const [grid, setGrid] = useState<Grid>(INITIAL_GRID);
  const [spinId, setSpinId] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [shown, setShown] = useState<SpinResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [nonce, setNonce] = useState<number | null>(null);
  const [tab, setTab] = useState<"paytable" | "history" | "fair">("paytable");
  const spinningRef = useRef(false);
  const stageRef = useRef<HTMLDivElement>(null);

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
        setError(tr("Недостатньо фішок. Забери щоденний бонус 🎁 або зменш ставку.", "Not enough chips. Grab the daily bonus 🎁 or lower your bet."));
      } else if (e instanceof ApiError && e.status === 401) {
        setError(tr("Сесія завершилась, увійди знову.", "Your session has ended, please sign in again."));
      } else if (e instanceof ApiError && e.status === 429) {
        setError(tr("Забагато обертів за хвилину — пригальмуй трохи 🙂", "Too many spins per minute — ease off the gas a little 🙂"));
      } else {
        setError(e instanceof Error ? e.message : tr("Помилка", "Error"));
      }
    } finally {
      spinningRef.current = false;
      setSpinning(false);
    }
  }, [me, bet, freeSpins, setWallet, refresh, tr]);

  // Пробіл — оберт
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== "Space" || (e.target as HTMLElement).closest("input, textarea, button, a")) return;
      e.preventDefault();
      void doSpin();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [doSpin]);

  const win = useMemo(() => (shown ? reelsWin(shown.result) : null), [shown]);
  // Трясіння сцени на великих виграшах (без перемонтування барабанів)
  const shake = useCallback(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    stageRef.current?.animate(
      [0, -6, 6, -5, 5, -3, 3, 0].map((x) => ({ transform: `translateX(${x}px)` })),
      { duration: 500, easing: "ease-out" },
    );
  }, []);

  if (!loading && !me) {
    return (
      <main className="mx-auto flex max-w-md flex-col items-center gap-5 px-4 py-24 text-center">
        <span className="float-y text-7xl">{cfg.gameEmoji}</span>
        <h1 className="font-display text-3xl">{cfg.gameName}</h1>
        <p className="text-neutral-300">
          {tr("Щоб грати, потрібен акаунт. Після реєстрації отримаєш ", "You need an account to play. Sign up and get ")}
          <b className="text-amber-300">{tr("10 000 фішок", "10,000 chips")}</b>.
        </p>
        <Link href="/login" className="btn-primary font-display rounded-2xl px-7 py-3 text-lg">
          {tr("Почати гру", "Start playing")}
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-4 px-2 pb-[calc(9.5rem+env(safe-area-inset-bottom))] pt-4 sm:gap-6 sm:px-4 sm:py-8">
      <div className="flex items-end justify-between gap-3">
        <h1 className="font-display px-1 text-xl sm:px-0 sm:text-4xl">
          {cfg.gameEmoji} <span className="text-gradient">{cfg.gameName}</span>
        </h1>
        <span className="hidden text-xs text-neutral-400 sm:inline">5×3 · {tr("20 ліній", "20 lines")} · RTP ≈ 96%</span>
      </div>

      {freeSpins > 0 && (
        <div className="bonus-banner glow-pulse flex items-center gap-2 rounded-2xl border border-orange-400/50 bg-gradient-to-r from-orange-600/30 via-red-600/20 to-orange-600/30 px-4 py-2.5 text-sm text-orange-100">
          <span className="text-xl">{cfg.id === "xmas" ? "❄️" : "🔥"}</span>
          <span>
            {tr(`${bonusName}! Залишилось`, `${bonusName}! Free spins left:`)} <b className="font-display text-lg text-white">{freeSpins}</b>{" "}
            {tr(
              `фріспінів · ставка ${formatChips(me!.wallet.freeSpinBet, loc)} · виграші ×${CAR_SLOT.scatter.freeSpinMultiplier}`,
              `· bet ${formatChips(me!.wallet.freeSpinBet, loc)} · wins ×${CAR_SLOT.scatter.freeSpinMultiplier}`,
            )}
          </span>
        </div>
      )}

      <div ref={stageRef} className="relative">
        <Reels grid={grid} spinId={spinId} win={win} />
        {shown && (
          <WinFx
            id={shown.betId}
            payout={shown.payout}
            bet={shown.bet}
            freeSpinsAwarded={shown.result.freeSpinsAwarded}
            onShake={shake}
          />
        )}
      </div>

      <div className="flex min-h-8 items-center justify-center text-center">
        {shown && shown.payout === 0 && shown.result.freeSpinsAwarded === 0 ? (
          <p className="text-sm text-neutral-500">{tr("Цього разу повз. Ще коло?", "No luck this lap. Another round?")}</p>
        ) : error ? (
          <p className="text-sm text-red-300">{error}</p>
        ) : null}
      </div>

      {/* Керування: на мобільному — закріплена панель унизу екрана, під великий палець */}
      <div className="glass dock fixed inset-x-0 bottom-0 z-30 flex flex-col items-center gap-2.5 rounded-t-3xl border-b-0 px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 sm:static sm:flex-row sm:justify-between sm:gap-4 sm:rounded-3xl sm:border-b sm:p-5">
        <div className="flex w-full flex-col items-center gap-2 sm:w-auto sm:items-start">
          <span className="hidden text-[11px] font-semibold uppercase tracking-widest text-neutral-400 sm:block">{tr("Ставка", "Bet")}</span>
          <div className="grid w-full grid-cols-6 gap-1 sm:flex sm:w-auto sm:gap-1.5" role="radiogroup" aria-label={tr("Ставка", "Bet")}>
            {BET_OPTIONS.map((b) => (
              <button
                key={b}
                role="radio"
                aria-checked={effectiveBet === b}
                disabled={spinning || freeSpins > 0}
                onClick={() => setBet(b)}
                className={`rounded-xl px-0 py-2 font-mono text-sm font-bold transition disabled:opacity-40 sm:min-w-12 sm:px-3 ${
                  effectiveBet === b
                    ? "scale-105 bg-gradient-to-b from-white to-neutral-200 text-black shadow-[0_0_18px_rgba(255,255,255,0.35)]"
                    : "btn-ghost text-neutral-200 hover:-translate-y-0.5"
                }`}
              >
                {b}
              </button>
            ))}
          </div>
        </div>
        <div className="flex w-full flex-col items-center gap-1.5 sm:w-auto">
          <button
            onClick={doSpin}
            disabled={spinning || loading || !canAfford}
            className={`btn-primary font-display h-14 w-full rounded-2xl px-12 text-xl sm:h-16 sm:w-64 ${spinning ? "" : "disabled:opacity-60"}`}
          >
            {spinning ? (
              <span className="inline-block animate-spin">{cfg.spinIcon}</span>
            ) : freeSpins > 0 ? (
              `FREE SPIN · ${freeSpins}`
            ) : (
              `SPIN · ${formatChips(effectiveBet, loc)}`
            )}
          </button>
          <span className="hidden text-xs text-neutral-500 sm:block">{tr("Пробіл — оберт", "Space bar to spin")}</span>
        </div>
      </div>

      {/* Мобільні вкладки: одна секція за раз; на sm+ видно все */}
      <div role="tablist" className="glass flex rounded-2xl p-1 text-sm sm:hidden">
        {(
          [
            ["paytable", tr("Виплати", "Paytable")],
            ["history", tr("Історія", "History")],
            ["fair", tr("Чесна гра", "Fair play")],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`flex-1 rounded-xl py-2 font-semibold transition ${tab === id ? "bg-white/15 text-white" : "text-neutral-400"}`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className={`glass rounded-3xl p-5 ${tab === "paytable" ? "" : "hidden sm:block"}`}>
          <h2 className="font-display mb-3 text-lg">{tr("Таблиця виплат", "Paytable")}</h2>
          <Paytable />
        </section>
        <div className={`flex-col gap-5 ${tab === "paytable" ? "hidden sm:flex" : "flex"}`}>
          <section className={`glass rounded-3xl p-5 ${tab === "history" ? "" : "hidden sm:block"}`}>
            <h2 className="font-display mb-3 text-lg">{tr("Останні оберти", "Recent spins")}</h2>
            {history.length === 0 ? (
              <p className="text-sm text-neutral-500">{tr("Поки порожньо — час крутити!", "Nothing yet — time to spin!")}</p>
            ) : (
              <ul className="flex flex-col divide-y divide-white/5 text-sm">
                {history.map((h) => (
                  <li key={h.betId} className="fade-up flex items-center gap-3 py-1.5 font-mono">
                    <span className="w-16 shrink-0 text-xs text-neutral-500">
                      {new Date(h.createdAt).toLocaleTimeString(loc, { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false })}
                    </span>
                    <span className="w-16 shrink-0">
                      {h.freeSpin ? <span className="text-orange-400">FREE</span> : `−${formatChips(h.bet, loc)}`}
                    </span>
                    <span className={h.payout > 0 ? (h.payout > h.bet ? "font-bold text-emerald-300" : "text-emerald-400/80") : "text-neutral-600"}>
                      {h.payout > 0 ? `+${formatChips(h.payout, loc)}` : "0"}
                    </span>
                    <span className="ml-auto text-xs text-neutral-600" title={h.fairness.serverSeedHash}>
                      #{h.fairness.nonce}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
          {me && (
            <div className={tab === "fair" ? "" : "hidden sm:block"}>
              <FairPlayCard nonce={nonce} />
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
