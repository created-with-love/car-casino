"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api, ApiError, type Wallet } from "@/lib/api";
import { formatChips, useSession } from "@/lib/session";

export function Header() {
  const { me, loading, logout, setWallet } = useSession();
  const [bonusMsg, setBonusMsg] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);

  const next = me?.wallet.nextDailyBonusAt ? new Date(me.wallet.nextDailyBonusAt).getTime() : 0;
  const bonusReady = !!me && next <= now;

  async function claim() {
    try {
      const r = await api<Pick<Wallet, "balance" | "nextDailyBonusAt"> & { amount: number }>(
        "/wallet/daily-bonus",
        { method: "POST" },
      );
      setWallet({ balance: r.balance, nextDailyBonusAt: r.nextDailyBonusAt });
      setBonusMsg(`+${formatChips(r.amount)} фішок!`);
      setTimeout(() => setBonusMsg(null), 2500);
    } catch (e) {
      setBonusMsg(e instanceof ApiError ? "Бонус ще не готовий" : "Помилка");
      setTimeout(() => setBonusMsg(null), 2500);
    }
  }

  return (
    <header className="sticky top-0 z-10 border-b border-white/10 bg-black/60 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-3">
        <Link href="/" className="text-lg font-bold tracking-tight">
          🏁 Car Casino
        </Link>
        <span className="hidden rounded-full border border-amber-500/40 px-2 py-0.5 text-[10px] uppercase tracking-wider text-amber-400 sm:inline">
          demo · no real money
        </span>
        <div className="ml-auto flex items-center gap-2 text-sm">
          {loading ? null : me ? (
            <>
              {bonusMsg && <span className="text-amber-400">{bonusMsg}</span>}
              <button
                onClick={claim}
                disabled={!bonusReady}
                title={bonusReady ? "Щоденний бонус" : `Доступно ${new Date(next).toLocaleString("uk-UA")}`}
                className="rounded-lg border border-white/15 px-3 py-1.5 hover:bg-white/10 disabled:opacity-40"
              >
                🎁 <span className="hidden sm:inline">Бонус</span>
              </button>
              <span className="rounded-lg bg-amber-500/15 px-3 py-1.5 font-mono font-semibold text-amber-300">
                🪙 {formatChips(me.wallet.balance)}
              </span>
              <span className="hidden text-neutral-400 sm:inline">{me.user.username}</span>
              <button onClick={logout} className="text-neutral-400 hover:text-white">
                Вийти
              </button>
            </>
          ) : (
            <Link href="/login" className="rounded-lg bg-amber-500 px-3 py-1.5 font-semibold text-black">
              Увійти
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
