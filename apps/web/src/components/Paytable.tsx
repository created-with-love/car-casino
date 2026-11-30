import { CAR_SLOT, SYMBOL_INFO, type LineSymbol } from "@car-casino/slot-engine/browser";

const ORDER: LineSymbol[] = ["WILD", "SPORTSCAR", "SUV", "HATCHBACK", "FUEL", "WHEEL", "WRENCH"];

export function Paytable() {
  const { scatter } = CAR_SLOT;
  return (
    <div className="flex flex-col gap-3 text-sm">
      <table className="w-full text-left">
        <thead className="text-xs text-neutral-500">
          <tr>
            <th className="py-1 font-normal">Символ</th>
            <th className="py-1 text-right font-normal">×3</th>
            <th className="py-1 text-right font-normal">×4</th>
            <th className="py-1 text-right font-normal">×5</th>
          </tr>
        </thead>
        <tbody className="font-mono">
          {ORDER.map((s) => (
            <tr key={s} className="border-t border-white/5">
              <td className="py-1.5 font-sans">
                <span className="mr-2 text-lg">{SYMBOL_INFO[s].emoji}</span>
                {SYMBOL_INFO[s].label}
              </td>
              {([3, 4, 5] as const).map((n) => (
                <td key={n} className="py-1.5 text-right">
                  {CAR_SLOT.paytable[s][n]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-xs text-neutral-400">
        Виплати в множниках ставки на лінію (ставка / {CAR_SLOT.paylines.length}). 🏁 Wild замінює все, крім
        🏆. Кубки платять будь-де: {Object.entries(scatter.pays).map(([n, x]) => `${n}→×${x}`).join(", ")} від
        ставки. Від {scatter.freeSpinsMinCount} кубків запускаються {scatter.freeSpinsAwarded} free spins «Нітро»,
        де всі виграші ×{scatter.freeSpinMultiplier}.
      </p>
    </div>
  );
}
