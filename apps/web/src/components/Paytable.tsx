"use client";

import { CAR_SLOT, type LineSymbol } from "@car-casino/slot-engine/browser";
import { useI18n } from "@/lib/i18n";
import { useTheme } from "@/lib/theme";
import { SymbolGlyph } from "./SymbolGlyph";

const ORDER: LineSymbol[] = ["WILD", "SPORTSCAR", "SUV", "HATCHBACK", "FUEL", "WHEEL", "WRENCH"];

export function Paytable() {
  const { tr, lang } = useI18n();
  const { sym, cfg } = useTheme();
  const W = sym("WILD").emoji;
  const S = sym("SCATTER").emoji;
  const bonus = lang === "uk" ? cfg.bonusName.uk : cfg.bonusName.en;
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
                <span className="mr-2 inline-block w-6 text-center text-lg">
                  <SymbolGlyph sym={sym(s)} />
                </span>
                {sym(s).label}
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
          `Виплати — множники ставки на лінію (ставка / ${CAR_SLOT.paylines.length}). ${W} Wild замінює все, крім ${S}. ${S} (Scatter) платить будь-де: ${pays} від ставки. Від ${scatter.freeSpinsMinCount} ${S} — ${scatter.freeSpinsAwarded} фріспінів «${bonus}», де всі виграші ×${scatter.freeSpinMultiplier}.`,
          `Pays are multipliers of the line bet (bet / ${CAR_SLOT.paylines.length}). ${W} Wild substitutes for everything except ${S}. ${S} (Scatter) pays anywhere: ${pays} of the bet. ${scatter.freeSpinsMinCount}+ ${S} give ${scatter.freeSpinsAwarded} ${bonus} free spins where every win is ×${scatter.freeSpinMultiplier}.`,
        )}
      </p>
    </div>
  );
}
