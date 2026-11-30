"use client";

import { useEffect, useState } from "react";
import { api, type Fairness } from "@/lib/api";
import { useI18n } from "@/lib/i18n";

interface Revealed {
  serverSeed: string;
  serverSeedHash: string;
  clientSeed: string;
  nonceUsed: number;
}

async function sha256Hex(s: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
}

export function FairnessPanel({ nonce }: { nonce: number | null }) {
  const { tr } = useI18n();
  const [current, setCurrent] = useState<Omit<Fairness, "serverSeed"> | null>(null);
  const [revealed, setRevealed] = useState<(Revealed & { verified: boolean }) | null>(null);
  const [clientSeed, setClientSeed] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<Omit<Fairness, "serverSeed">>("/fairness").then(setCurrent).catch(() => {});
  }, []);

  async function rotate() {
    setBusy(true);
    try {
      const r = await api<{ revealed: Revealed; current: Omit<Fairness, "serverSeed"> }>("/fairness/rotate", {
        json: clientSeed ? { clientSeed } : {},
      });
      // Перевіряємо прямо в браузері: hash розкритого seed = той, що показували до ігор.
      const verified = (await sha256Hex(r.revealed.serverSeed)) === r.revealed.serverSeedHash;
      setRevealed({ ...r.revealed, verified });
      setCurrent(r.current);
      setClientSeed("");
    } finally {
      setBusy(false);
    }
  }

  if (!current) return null;
  const shownNonce = nonce ?? current.nonce;

  return (
    <div className="flex flex-col gap-3 text-sm">
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
        <dt className="text-neutral-500">{tr("Hash server seed", "Server seed hash")}</dt>
        <dd className="truncate font-mono text-xs" title={current.serverSeedHash}>
          {current.serverSeedHash}
        </dd>
        <dt className="text-neutral-500">Client seed</dt>
        <dd className="truncate font-mono text-xs">{current.clientSeed}</dd>
        <dt className="text-neutral-500">{tr("Наступний nonce", "Next nonce")}</dt>
        <dd className="font-mono text-xs">{shownNonce}</dd>
      </dl>
      <div className="flex gap-2">
        <input
          value={clientSeed}
          onChange={(e) => setClientSeed(e.target.value)}
          placeholder={tr("Новий client seed (необов’язково)", "New client seed (optional)")}
          maxLength={64}
          className="min-w-0 flex-1 rounded-lg border border-white/15 bg-black/20 px-2 py-1.5 text-xs outline-none transition focus:border-amber-400/60"
        />
        <button
          onClick={rotate}
          disabled={busy}
          className="btn-ghost shrink-0 rounded-lg px-3 py-1.5 text-xs disabled:opacity-50"
        >
          {tr("Змінити seed", "Rotate seed")}
        </button>
      </div>
      {revealed && (
        <div className="rounded-lg bg-white/5 p-3 text-xs">
          <p className="mb-1 font-semibold">
            {revealed.verified ? tr("✅ Hash збігся", "✅ Hash matches") : tr("❌ Hash НЕ збігся", "❌ Hash does NOT match")}:{" "}
            {tr(`розкрито server seed для ${revealed.nonceUsed} обертів`, `server seed revealed for ${revealed.nonceUsed} spins`)}
          </p>
          <p className="break-all font-mono text-neutral-300">{revealed.serverSeed}</p>
          <p className="mt-2 text-neutral-400">
            {tr("Будь-який оберт можна відтворити:", "Any spin can be replayed:")}{" "}
            <code className="text-neutral-200">spin({"{"} serverSeed, clientSeed: &quot;{revealed.clientSeed}&quot;, nonce, bet {"}"})</code>{" "}
            {tr("з", "with")} <code>@car-casino/slot-engine</code>.
          </p>
        </div>
      )}
    </div>
  );
}

/**
 * Компактна картка «Чесна гра»: людське пояснення, а технічні дані й ротація seed —
 * лише для тих, хто розгорне «Як це працює».
 */
export function FairPlayCard({ nonce }: { nonce: number | null }) {
  const { tr } = useI18n();
  const [open, setOpen] = useState(false);
  const steps = [
    tr(
      "Перед твоїм обертом сервер «запечатує» секретне число й показує лише його відбиток — змінити його потім неможливо.",
      "Before you spin, the server seals a secret number and shows only its fingerprint — it can’t be changed afterwards.",
    ),
    tr(
      "Результат залежить і від твого числа (client seed), яке сервер наперед не знає, тож підлаштувати оберт під тебе не вийде.",
      "The result also depends on your own number (client seed), which the server can’t know in advance — so it can’t rig a spin against you.",
    ),
    tr(
      "Натисни «Змінити seed» — сервер відкриє «конверт», а браузер сам перевірить, що відбиток збігається. Будь-який оберт можна перерахувати.",
      "Hit “Rotate seed” and the server opens the envelope; your browser checks the fingerprint matches. Any spin can be recomputed.",
    ),
  ];

  return (
    <section className="glass rounded-3xl p-5">
      <div className="flex items-start gap-3">
        <span className="text-2xl">🛡️</span>
        <div className="flex-1">
          <h2 className="font-display text-lg">{tr("Чесна гра", "Fair play")}</h2>
          <p className="text-sm text-neutral-400">
            {tr("Результат кожного оберту визначено наперед — і ти можеш це перевірити.", "Every spin is sealed in advance — and you can check it.")}
          </p>
        </div>
      </div>
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-amber-300 transition hover:text-amber-200"
      >
        {tr("Як це працює", "How it works")}
        <span className={`transition-transform ${open ? "rotate-180" : ""}`}>▾</span>
      </button>
      {open && (
        <div className="fade-up mt-4 flex flex-col gap-4">
          <ol className="flex flex-col gap-3 text-sm text-neutral-300">
            {steps.map((s, i) => (
              <li key={i} className="flex gap-3">
                <span className="font-display grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-white/10 text-xs">{i + 1}</span>
                <span>{s}</span>
              </li>
            ))}
          </ol>
          <div className="rounded-2xl border border-white/10 bg-black/25 p-4">
            <FairnessPanel nonce={nonce} />
          </div>
        </div>
      )}
    </section>
  );
}
