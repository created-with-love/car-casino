import { CAR_SLOT, SYMBOLS, SYMBOL_INFO } from "@car-casino/slot-engine";

const games = [
  {
    id: "car-slot",
    title: "Nitro Reels",
    description: "Слот 5×3, 20 ліній, Wild 🏁, Scatter 🏆 і free spins «Нітро» ×2.",
    available: true,
  },
  { id: "dice", title: "Dice", description: "Вище чи нижче числа.", available: false },
  { id: "crash", title: "Crash", description: "Real-time множник для багатьох гравців.", available: false },
];

export default function Lobby() {
  const preview = SYMBOLS.map((s) => SYMBOL_INFO[s].emoji);

  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col gap-10 px-4 py-12 sm:px-8">
      <header className="flex flex-col gap-3">
        <span className="w-fit rounded-full border border-amber-500/40 bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-600 dark:text-amber-400">
          Demo · тільки віртуальні фішки · без реальних грошей
        </span>
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Car Casino</h1>
        <p className="max-w-2xl text-neutral-600 dark:text-neutral-400">
          Пет-проєкт на Next.js + NestJS + PostgreSQL. Provably fair результати рахує сервер, а баланс
          зберігається в ledger.
        </p>
      </header>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {games.map((g) => (
          <article
            key={g.id}
            className="flex flex-col gap-3 rounded-2xl border border-neutral-200 p-5 dark:border-neutral-800"
          >
            {g.id === "car-slot" && (
              <div className="grid grid-cols-4 gap-1 rounded-xl bg-neutral-100 p-3 text-center text-2xl dark:bg-neutral-900">
                {preview.map((e, i) => (
                  <span key={i}>{e}</span>
                ))}
              </div>
            )}
            <h2 className="text-lg font-semibold">{g.title}</h2>
            <p className="text-sm text-neutral-600 dark:text-neutral-400">{g.description}</p>
            <button
              disabled
              className="mt-auto rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-40 dark:bg-white dark:text-neutral-900"
            >
              {g.available ? "Скоро можна грати" : "У розробці"}
            </button>
          </article>
        ))}
      </section>

      <footer className="text-xs text-neutral-500">
        {CAR_SLOT.paylines.length} ліній · free spins ×{CAR_SLOT.scatter.freeSpinMultiplier} · RTP ≈ 96%
      </footer>
    </main>
  );
}
