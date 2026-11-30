"use client";

import { useEffect, useState } from "react";
import { api, type Fairness } from "@/lib/api";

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
        <dt className="text-neutral-500">Hash server seed</dt>
        <dd className="truncate font-mono text-xs" title={current.serverSeedHash}>
          {current.serverSeedHash}
        </dd>
        <dt className="text-neutral-500">Client seed</dt>
        <dd className="truncate font-mono text-xs">{current.clientSeed}</dd>
        <dt className="text-neutral-500">Наступний nonce</dt>
        <dd className="font-mono text-xs">{shownNonce}</dd>
      </dl>
      <div className="flex gap-2">
        <input
          value={clientSeed}
          onChange={(e) => setClientSeed(e.target.value)}
          placeholder="Новий client seed (необов’язково)"
          maxLength={64}
          className="min-w-0 flex-1 rounded-lg border border-white/15 bg-transparent px-2 py-1.5 text-xs"
        />
        <button
          onClick={rotate}
          disabled={busy}
          className="rounded-lg border border-white/15 px-3 py-1.5 text-xs hover:bg-white/10 disabled:opacity-50"
        >
          Змінити seed
        </button>
      </div>
      {revealed && (
        <div className="rounded-lg bg-white/5 p-3 text-xs">
          <p className="mb-1 font-semibold">
            {revealed.verified ? "✅ Hash збігся" : "❌ Hash НЕ збігся"}: розкрито server seed для{" "}
            {revealed.nonceUsed} обертів
          </p>
          <p className="break-all font-mono text-neutral-300">{revealed.serverSeed}</p>
          <p className="mt-2 text-neutral-400">
            Будь-який оберт можна відтворити:{" "}
            <code className="text-neutral-200">spin({"{"} serverSeed, clientSeed: &quot;{revealed.clientSeed}&quot;, nonce, bet {"}"})</code>{" "}
            з <code>@car-casino/slot-engine</code>.
          </p>
        </div>
      )}
    </div>
  );
}
