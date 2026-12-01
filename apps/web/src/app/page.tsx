import Link from "next/link";
import { getTr } from "@/lib/i18n-server";
import { getThemeConfig } from "@/lib/theme-server";
import { SymbolGlyph } from "@/components/SymbolGlyph";

export default async function Lobby() {
  const { tr, lang } = await getTr();
  const cfg = await getThemeConfig();
  const L = (l: { uk: string; en: string }) => (lang === "uk" ? l.uk : l.en);
  const S = (k: keyof typeof cfg.symbols) => cfg.symbols[k].emoji;
  const bonus = L(cfg.bonusName);
  const PERKS = [
    { icon: "🎁", title: tr("10 000 фішок на старті", "10,000 chips to start"), text: tr("І ще +1 000 щодня — просто зайди й натисни подарунок.", "Plus 1,000 more every day — just drop by and tap the gift.") },
    { icon: cfg.bonusIcon, title: tr(`Фріспіни «${bonus}»`, `${bonus} free spins`), text: tr(`Три ${S("SCATTER")} — і 10 безкоштовних обертів, де кожен виграш ×2.`, `Three ${S("SCATTER")} unlock 10 free spins where every win is doubled.`) },
    { icon: S("WILD"), title: tr(`${cfg.symbols.WILD.uk.replace(" (Wild)", "")} = Wild`, `${cfg.symbols.WILD.en.replace(" (Wild)", "")} = Wild`), text: tr(`${S("WILD")} замінює будь-який символ, крім ${S("SCATTER")}, і добудовує лінію.`, `${S("WILD")} stands in for any symbol except ${S("SCATTER")} and completes the line.`) },
    { icon: "✅", title: tr("Чесні оберти", "Provably fair"), text: tr("Кожен результат можна перевірити: сервер наперед «запечатує» seed.", "Every result can be verified: the server seals its seed before you spin.") },
  ];

  const STEPS = [
    { n: 1, text: tr("Зареєструйся за 10 секунд — через Google або з паролем", "Sign up in 10 seconds — with Google or a password") },
    { n: 2, text: tr("Обери ставку й тисни SPIN (або пробіл)", "Pick your bet and hit SPIN (or the space bar)") },
    { n: 3, text: tr("Збирай 3+ однакові символи зліва направо на будь-якій з 20 ліній", "Line up 3+ matching symbols from the left on any of 20 lines") },
  ];

  const STATS = [
    { v: "20", l: tr("ліній", "lines") },
    { v: "×2500", l: tr("макс. на лінії", "top line pay") },
    { v: "10", l: tr(`фріспінів «${bonus}» ×2`, `${bonus} free spins ×2`) },
    { v: "≈96%", l: "RTP" },
  ];

  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-16 px-4 pb-16 pt-10 sm:pt-16">
      {/* Hero */}
      <section className="grid items-center gap-10 md:grid-cols-[1.1fr_0.9fr]">
        <div className="fade-up flex flex-col gap-5">
          <span className="w-fit rounded-full border border-pink-400/40 bg-pink-500/10 px-3 py-1 text-xs font-semibold text-pink-200">
            {L(cfg.hero.badge)}
          </span>
          <h1 className="font-display text-[2.6rem] leading-[1.05] min-[420px]:text-5xl sm:text-6xl">
            {L(cfg.hero.title1)}
            <br />
            <span className="text-gradient">{L(cfg.hero.title2)}</span>
          </h1>
          <p className="max-w-md text-lg text-neutral-300">
            {L(cfg.hero.lead)}
            <b className="text-amber-300">{tr("10 000 фішок", "10,000 chips")}</b>
            {tr(" у подарунок.", " on the house.")}
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Link href="/slots/car" className="btn-primary font-display rounded-2xl px-7 py-3.5 text-lg">
              {tr(`Грати в ${cfg.gameName} →`, `Play ${cfg.gameName} →`)}
            </Link>
            <span className="text-xs text-neutral-500">{tr("Фішки віртуальні — тільки для розваги", "Virtual chips — just for fun")}</span>
          </div>
        </div>

        <div className="fade-up float-y mx-auto w-full max-w-sm [animation-delay:150ms]">
          <div className="reels-frame">
            <div className="grid grid-cols-3 gap-2 rounded-[1.4rem] bg-[#0b0914] p-3">
              {cfg.hero.preview.map((col, i) => (
                <div key={i} className="h-24 overflow-hidden rounded-xl bg-gradient-to-b from-neutral-900 via-neutral-800 to-neutral-900 sm:h-28">
                  <div className="reel-cycle flex h-[400%] flex-col" style={{ animationDelay: `${i * 0.25}s` }}>
                    {col.map((s, j) => (
                      <div key={j} className="grid h-1/4 place-items-center text-5xl sm:text-6xl">
                        <SymbolGlyph sym={cfg.symbols[s]} />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
          <p className="font-display mt-4 text-center text-sm text-amber-200/80">{tr(`ДЖЕКПОТ НА ЛІНІЇ: ×2500 ${S("WILD")}`, `TOP LINE PAY: ×2500 ${S("WILD")}`)}</p>
        </div>
      </section>

      {/* Перки */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {PERKS.map((p, i) => (
          <div key={p.title} className="glass card-hover fade-up rounded-2xl p-5" style={{ animationDelay: `${200 + i * 80}ms` }}>
            <div className="mb-3 text-3xl">{p.icon}</div>
            <h3 className="mb-1 font-semibold">{p.title}</h3>
            <p className="text-sm text-neutral-400">{p.text}</p>
          </div>
        ))}
      </section>

      {/* Гра */}
      <section className="flex flex-col gap-5">
        <h2 className="font-display text-2xl sm:text-3xl">{tr("Гараж ігор", "Game garage")}</h2>
        <Link
          href="/slots/car"
          className="glass card-hover group grid gap-6 overflow-hidden rounded-3xl p-6 sm:p-8 md:grid-cols-[auto_1fr] md:items-center"
        >
          <div className="relative mx-auto grid h-36 w-36 place-items-center rounded-3xl bg-gradient-to-br from-amber-400/25 via-pink-500/20 to-violet-500/25 sm:h-44 sm:w-44">
            <span className="text-8xl transition-transform duration-500 group-hover:-rotate-6 group-hover:scale-110 sm:text-9xl">{cfg.gameEmoji}</span>
            <span className="absolute -right-2 -top-2 rounded-full bg-gradient-to-r from-amber-400 to-pink-500 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-black">
              🔥 Hot
            </span>
          </div>
          <div className="flex flex-col gap-4">
            <div>
              <h3 className="font-display text-3xl">{cfg.gameName}</h3>
              <p className="mt-1 text-neutral-300">
                {L(cfg.gameBlurb)}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {STATS.map((st) => (
                <div key={st.l} className="rounded-xl border border-white/10 bg-black/25 px-3 py-2">
                  <div className="font-display text-xl text-amber-300">{st.v}</div>
                  <div className="text-xs text-neutral-400">{st.l}</div>
                </div>
              ))}
            </div>
            <span className="btn-primary font-display w-full rounded-xl py-3 text-center text-lg sm:w-56">{tr("Грати", "Play")} →</span>
          </div>
        </Link>
      </section>

      {/* Як грати */}
      <section className="glass rounded-3xl p-6 sm:p-8">
        <h2 className="font-display mb-6 text-2xl">{tr("Як грати", "How to play")}</h2>
        <ol className="grid gap-5 sm:grid-cols-3">
          {STEPS.map((s) => (
            <li key={s.n} className="flex items-start gap-3">
              <span className="font-display grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-amber-400 to-pink-500 text-lg text-black">
                {s.n}
              </span>
              <span className="pt-1.5 text-neutral-300">{s.text}</span>
            </li>
          ))}
        </ol>
      </section>

      <footer className="text-center text-xs text-neutral-500">
        {tr(
          "Демо-проєкт для розваги. Фішки віртуальні: їх не можна купити, продати чи вивести. 18+",
          "A demo for fun. Chips are virtual: they can’t be bought, sold or withdrawn. 18+",
        )}
      </footer>
    </main>
  );
}
