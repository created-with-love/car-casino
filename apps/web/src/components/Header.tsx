"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { api, ApiError, type Wallet } from "@/lib/api";
import { LangSwitch, useI18n } from "@/lib/i18n";
import { ThemeSwitch, useTheme } from "@/lib/theme";
import { formatChips, useSession } from "@/lib/session";
import { useToast } from "@/lib/toast";

function Balance({ value }: { value: number }) {
  const { tr, loc } = useI18n();
  // «підстрибує», коли баланс зростає
  const prev = useRef(value);
  const [bumpKey, setBumpKey] = useState(0);
  useEffect(() => {
    if (value > prev.current) setBumpKey((k) => k + 1);
    prev.current = value;
  }, [value]);

  return (
    <span
      key={bumpKey}
      className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-amber-400/30 bg-gradient-to-b from-amber-400/20 to-amber-600/10 px-2.5 py-1.5 font-mono text-sm font-bold tabular-nums text-amber-200 shadow-[0_0_20px_-6px_rgba(255,176,32,0.6)] sm:px-3 ${bumpKey ? "bump" : ""}`}
      title={tr("Баланс фішок", "Chip balance")}
    >
      <span aria-hidden>🪙</span>
      {formatChips(value, loc)}
    </span>
  );
}

export function Header() {
  const { me, loading, logout, setWallet } = useSession();
  const toast = useToast();
  const { tr, loc } = useI18n();
  const { cfg } = useTheme();
  const [now, setNow] = useState(() => Date.now());
  const [claiming, setClaiming] = useState(false);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);

  const next = me?.wallet.nextDailyBonusAt ? new Date(me.wallet.nextDailyBonusAt).getTime() : 0;
  const bonusReady = !!me && next <= now;

  async function claim() {
    if (!bonusReady) {
      const when = new Date(next).toLocaleString(loc, { hour: "2-digit", minute: "2-digit", day: "numeric", month: "short" });
      toast(tr(`Наступний бонус: ${when}`, `Next bonus: ${when}`));
      return;
    }
    setClaiming(true);
    try {
      const r = await api<Pick<Wallet, "balance" | "nextDailyBonusAt"> & { amount: number }>("/wallet/daily-bonus", {
        method: "POST",
      });
      setWallet({ balance: r.balance, nextDailyBonusAt: r.nextDailyBonusAt });
      setNow(Date.now());
      toast(tr(`🎁 +${formatChips(r.amount, loc)} фішок! Повертайся завтра`, `🎁 +${formatChips(r.amount, loc)} chips! Come back tomorrow`), "success");
    } catch (e) {
      toast(e instanceof ApiError ? tr("Бонус ще не готовий", "The bonus isn’t ready yet") : tr("Помилка, спробуй ще раз", "Something went wrong, try again"), "error");
    } finally {
      setClaiming(false);
    }
  }

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#07060d]/70 backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-5xl items-center gap-2 px-3 sm:gap-3 sm:px-4">
        <Link href="/" className="group flex shrink-0 items-center gap-2">
          <span className="text-xl transition-transform duration-300 group-hover:-rotate-12 group-hover:scale-110">{cfg.logo}</span>
          <span className="font-display text-gradient hidden text-lg min-[400px]:inline">Car Casino</span>
        </Link>
        <span className="hidden rounded-full border border-amber-500/40 px-2 py-0.5 text-[10px] uppercase tracking-wider text-amber-300 md:inline">
          {tr("demo · віртуальні фішки", "demo · virtual chips")}
        </span>

        <div className="ml-auto flex min-w-0 items-center gap-1.5 sm:gap-2">
          <ThemeSwitch />
          <LangSwitch />
          {loading ? (
            <span className="h-8 w-24 animate-pulse rounded-xl bg-white/10" />
          ) : me ? (
            <>
              <button
                onClick={claim}
                disabled={claiming}
                aria-label={bonusReady ? tr("Забрати щоденний бонус", "Claim the daily bonus") : tr("Щоденний бонус ще не готовий", "Daily bonus not ready yet")}
                title={bonusReady ? tr("Забрати +1 000 фішок", "Claim +1,000 chips") : tr("Бонус ще не готовий", "Bonus not ready yet")}
                className={`btn-ghost relative inline-flex h-9 w-9 shrink-0 items-center justify-center whitespace-nowrap rounded-xl text-lg sm:w-auto sm:px-3 ${
                  bonusReady ? "glow-pulse border-amber-400/60" : "opacity-60"
                }`}
              >
                <span className={bonusReady ? "inline-block animate-bounce" : ""}>🎁</span>
                <span className="ml-1.5 hidden text-sm sm:inline">{tr("Бонус", "Bonus")}</span>
                {bonusReady && <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-pink-500 ring-2 ring-[#07060d]" />}
              </button>
              <Balance value={me.wallet.balance} />
              <span className="hidden max-w-[10rem] truncate text-sm text-neutral-400 lg:inline">{me.user.username}</span>
              <button
                onClick={logout}
                aria-label={tr("Вийти", "Sign out")}
                title={tr("Вийти", "Sign out")}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center whitespace-nowrap rounded-xl text-neutral-400 transition hover:bg-white/10 hover:text-white sm:w-auto sm:px-2 sm:text-sm"
              >
                <svg className="h-5 w-5 sm:hidden" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
                </svg>
                <span className="hidden sm:inline">{tr("Вийти", "Sign out")}</span>
              </button>
            </>
          ) : (
            <Link href="/login" className="btn-primary rounded-xl px-4 py-1.5 text-sm font-bold">
              {tr("Увійти", "Sign in")}
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
