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

export const SYMBOL_INFO: Record<SlotSymbol, { emoji: string; label: string; labelEn: string }> = {
  WRENCH: { emoji: '🔧', label: 'Гайковий ключ', labelEn: 'Wrench' },
  WHEEL: { emoji: '🛞', label: 'Колесо', labelEn: 'Wheel' },
  FUEL: { emoji: '⛽', label: 'Каністра', labelEn: 'Fuel can' },
  HATCHBACK: { emoji: '🚗', label: 'Хетчбек', labelEn: 'Hatchback' },
  SUV: { emoji: '🚙', label: 'Позашляховик', labelEn: 'SUV' },
  SPORTSCAR: { emoji: '🏎️', label: 'Спорткар', labelEn: 'Sports car' },
  WILD: { emoji: '🏁', label: 'Фініш (Wild)', labelEn: 'Finish flag (Wild)' },
  SCATTER: { emoji: '🏆', label: 'Кубок (Scatter)', labelEn: 'Trophy (Scatter)' },
};
