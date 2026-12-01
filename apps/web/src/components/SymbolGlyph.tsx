import { DashIcon, type DashIconName } from "./DashIcons";

/** Символ слота в поточній темі: SVG-лампочка, якщо тема її задає, інакше емодзі. */
export function SymbolGlyph({ sym, className }: { sym: { emoji: string; icon?: DashIconName }; className?: string }) {
  return sym.icon ? <DashIcon name={sym.icon} className={className} /> : <>{sym.emoji}</>;
}
