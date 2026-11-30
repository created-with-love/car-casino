export const SYMBOLS = [
  'WRENCH',
  'WHEEL',
  'FUEL',
  'HATCHBACK',
  'SUV',
  'SPORTSCAR',
  'WILD',
  'SCATTER',
] as const;

export type SlotSymbol = (typeof SYMBOLS)[number];

/** Символи, що платять по лініях (усі, крім Scatter). */
export type LineSymbol = Exclude<SlotSymbol, 'SCATTER'>;

export const SYMBOL_INFO: Record<SlotSymbol, { emoji: string; label: string }> = {
  WRENCH: { emoji: '🔧', label: 'Гайковий ключ' },
  WHEEL: { emoji: '🛞', label: 'Колесо' },
  FUEL: { emoji: '⛽', label: 'Каністра' },
  HATCHBACK: { emoji: '🚗', label: 'Хетчбек' },
  SUV: { emoji: '🚙', label: 'Позашляховик' },
  SPORTSCAR: { emoji: '🏎️', label: 'Спорткар' },
  WILD: { emoji: '🏁', label: 'Фініш (Wild)' },
  SCATTER: { emoji: '🏆', label: 'Кубок (Scatter)' },
};
