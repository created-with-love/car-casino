import Link from "next/link";
import { CAR_SLOT, SYMBOLS, SYMBOL_INFO } from "@car-casino/slot-engine/browser";

const games = [
  {
    href: "/slots/car",
    title: "Nitro Reels",
    description: "Слот 5×3, 20 ліній, Wild 🏁, Scatter 🏆 і free spins «Нітро» ×2.",
  },
  { title: "Dice", description: "Вище чи нижче числа." },
  { title: "Crash", description: "Real-time множник для багатьох гравців." },
];

export default function Lobby() {
  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-10 px-4 py-12">
      <section className="flex flex-col gap-3">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Car Casino</h1>
        <p className="max-w-2xl text-neutral-400">
          Пет-проєкт на Next.js + NestJS + PostgreSQL. Результат кожного оберту рахує сервер, і його
          можна перевірити (provably fair). Баланс зберігається в ledger. Фішки віртуальні, реальних
          грошей тут немає.
        </p>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {games.map((g) => (
          <article key={g.title} className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
            {g.href && (
              <div className="grid grid-cols-4 gap-1 rounded-xl bg-black/40 p-3 text-center text-2xl">
                {SYMBOLS.map((s) => (
                  <span key={s}>{SYMBOL_INFO[s].emoji}</span>
                ))}
              </div>
            )}
            <h2 className="text-lg font-semibold">{g.title}</h2>
            <p className="text-sm text-neutral-400">{g.description}</p>
            {g.href ? (
              <Link href={g.href} className="mt-auto rounded-lg bg-amber-500 px-4 py-2 text-center text-sm font-semibold text-black">
                Грати
              </Link>
            ) : (
              <span className="mt-auto rounded-lg border border-white/10 px-4 py-2 text-center text-sm text-neutral-500">
                У розробці
              </span>
            )}
          </article>
        ))}
      </section>

      <footer className="text-xs text-neutral-500">
        Nitro Reels: {CAR_SLOT.paylines.length} ліній · free spins ×{CAR_SLOT.scatter.freeSpinMultiplier} · RTP ≈ 96%
      </footer>
    </main>
  );
}
