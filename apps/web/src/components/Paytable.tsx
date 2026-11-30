"use client";

import { CAR_SLOT, SYMBOL_INFO, type LineSymbol } from "@car-casino/slot-engine/browser";
import { useI18n } from "@/lib/i18n";

const ORDER: LineSymbol[] = ["WILD", "SPORTSCAR", "SUV", "HATCHBACK", "FUEL", "WHEEL", "WRENCH"];

export function Paytable() {
  const { tr, lang } = useI18n();
  const { scatter } = CAR_SLOT;
  const pays = Object.entries(scatter.pays)
    .map(([n, x]) => `${n}→×${x}`)
    .join(", ");
  return (
    <div className="flex flex-col gap-3 text-sm">
      <table className="w-full text-left">
        <thead className="text-xs text-neutral-500">
          <tr>
            <th className="py-1 font-normal">{tr("Символ", "Symbol")}</th>
            <th className="py-1 text-right font-normal">×3</th>
            <th className="py-1 text-right font-normal">×4</th>
            <th className="py-1 text-right font-normal">×5</th>
          </tr>
        </thead>
        <tbody className="font-mono">
          {ORDER.map((s) => (
            <tr key={s} className="border-t border-white/5 transition-colors hover:bg-white/5">
              <td className="py-1.5 font-sans">
                <span className="mr-2 text-lg">{SYMBOL_INFO[s].emoji}</span>
                {lang === "uk" ? SYMBOL_INFO[s].label : SYMBOL_INFO[s].labelEn}
              </td>
              {([3, 4, 5] as const).map((n) => (
                <td key={n} className={`py-1.5 text-right ${n === 5 ? "font-bold text-amber-300" : ""}`}>
                  {CAR_SLOT.paytable[s][n]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-xs leading-relaxed text-neutral-400">
        {tr(
          `Виплати — множники ставки на лінію (ставка / ${CAR_SLOT.paylines.length}). 🏁 Wild замінює все, крім 🏆. Кубки платять будь-де: ${pays} від ставки. Від ${scatter.freeSpinsMinCount} кубків — ${scatter.freeSpinsAwarded} фріспінів «Нітро», де всі виграші ×${scatter.freeSpinMultiplier}.`,
          `Pays are multipliers of the line bet (bet / ${CAR_SLOT.paylines.length}). 🏁 Wild substitutes for everything except 🏆. Trophies pay anywhere: ${pays} of the bet. ${scatter.freeSpinsMinCount}+ trophies give ${scatter.freeSpinsAwarded} Nitro free spins where every win is ×${scatter.freeSpinMultiplier}.`,
        )}
      </p>
    </div>
  );
}
