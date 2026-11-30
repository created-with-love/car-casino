import type { SlotSymbol } from "@car-casino/slot-engine/browser";

/**
 * Тема — це «скін» гри: іконки, назви, фон, кольори й анімації.
 * Математика (стрічки, виплати, RTP, provably fair) однакова для всіх тем —
 * сервер теми не бачить, тож будь-який оберт перевіряється так само.
 */
export type Theme = "car" | "xmas";
export const THEMES: Theme[] = ["car", "xmas"];
export const THEME_COOKIE = "theme";
export const DEFAULT_THEME: Theme = "car";
export const parseTheme = (v: string | undefined | null): Theme => (v === "xmas" ? "xmas" : "car");

type L = { uk: string; en: string };

export interface ThemeConfig {
  id: Theme;
  /** Іконка теми в перемикачі */
  icon: string;
  name: L;
  logo: string;
  /** Іконка, що крутиться на кнопці SPIN під час оберту */
  spinIcon: string;
  gameName: string;
  gameEmoji: string;
  bonusName: L; // «Нітро» / «Снігопад»
  bonusShout: L; // «НІТРО!» / «СНІГОПАД!»
  symbols: Record<SlotSymbol, { emoji: string; uk: string; en: string }>;
  hero: {
    badge: L;
    title1: L;
    title2: L;
    lead: L;
    preview: SlotSymbol[][];
  };
  /** Короткий опис гри в лобі */
  gameBlurb: L;
  /** Кольори конфеті */
  confetti: string[];
  bonusConfetti: string[];
  /** Емодзі, що летять разом з конфеті (сніжинки тощо) */
  confettiShapes?: string[];
}

export const THEME_CONFIG: Record<Theme, ThemeConfig> = {
  car: {
    id: "car",
    icon: "🏎️",
    name: { uk: "Авто", en: "Cars" },
    logo: "🏁",
    spinIcon: "🏁",
    gameName: "Nitro Reels",
    gameEmoji: "🏎️",
    bonusName: { uk: "Нітро", en: "Nitro" },
    bonusShout: { uk: "НІТРО!", en: "NITRO!" },
    symbols: {
      WRENCH: { emoji: "🔧", uk: "Гайковий ключ", en: "Wrench" },
      WHEEL: { emoji: "🛞", uk: "Колесо", en: "Wheel" },
      FUEL: { emoji: "⛽", uk: "Каністра", en: "Fuel can" },
      HATCHBACK: { emoji: "🚗", uk: "Хетчбек", en: "Hatchback" },
      SUV: { emoji: "🚙", uk: "Позашляховик", en: "SUV" },
      SPORTSCAR: { emoji: "🏎️", uk: "Спорткар", en: "Sports car" },
      WILD: { emoji: "🏁", uk: "Фініш (Wild)", en: "Finish flag (Wild)" },
      SCATTER: { emoji: "🏆", uk: "Кубок (Scatter)", en: "Trophy (Scatter)" },
    },
    hero: {
      badge: { uk: "🏁 Заводь мотор — старт уже зараз", en: "🏁 Start your engines" },
      title1: { uk: "Крути барабани.", en: "Spin the reels." },
      title2: { uk: "Лови Нітро.", en: "Catch the Nitro." },
      lead: {
        uk: "Автомобільний слот, де спорткари приносять ×1000, кубки запускають фріспіни, а на старті ти вже маєш ",
        en: "A car slot where sports cars pay ×1000, trophies trigger free spins, and you start with ",
      },
      preview: [
        ["SPORTSCAR", "WILD", "SUV", "SCATTER"],
        ["SCATTER", "SPORTSCAR", "HATCHBACK", "WILD"],
        ["WILD", "SUV", "SPORTSCAR", "FUEL"],
      ],
    },
    gameBlurb: {
      uk: "Спорткари, позашляховики й фінішний прапор на п’яти барабанах. Збери п’ять 🏎️ — і лінія принесе ×1000!",
      en: "Sports cars, SUVs and the finish flag on five reels. Land five 🏎️ and the line pays ×1000!",
    },
    confetti: ["#22e58b", "#ffb020", "#ff3d81", "#2de2e6", "#ffffff"],
    bonusConfetti: ["#ff3d00", "#ff9100", "#ffd600", "#ffffff"],
  },
  xmas: {
    id: "xmas",
    icon: "🎄",
    name: { uk: "Новий рік", en: "Holidays" },
    logo: "🎅",
    spinIcon: "🎅",
    gameName: "Jingle Reels",
    gameEmoji: "🎅",
    bonusName: { uk: "Снігопад", en: "Snowfall" },
    bonusShout: { uk: "СНІГОПАД!", en: "SNOWFALL!" },
    symbols: {
      WRENCH: { emoji: "🍬", uk: "Цукерка", en: "Candy" },
      WHEEL: { emoji: "🔔", uk: "Дзвіночок", en: "Bell" },
      FUEL: { emoji: "🧦", uk: "Шкарпетка", en: "Stocking" },
      HATCHBACK: { emoji: "⛄", uk: "Сніговик", en: "Snowman" },
      SUV: { emoji: "🦌", uk: "Олень", en: "Reindeer" },
      SPORTSCAR: { emoji: "🎅", uk: "Санта", en: "Santa" },
      WILD: { emoji: "❄️", uk: "Сніжинка (Wild)", en: "Snowflake (Wild)" },
      SCATTER: { emoji: "🎄", uk: "Ялинка (Scatter)", en: "Tree (Scatter)" },
    },
    hero: {
      badge: { uk: "🎄 Святковий сезон уже тут", en: "🎄 The holiday season is here" },
      title1: { uk: "Крути барабани.", en: "Spin the reels." },
      title2: { uk: "Лови снігопад.", en: "Catch the snowfall." },
      lead: {
        uk: "Новорічний слот, де Санта приносить ×1000, ялинки запускають фріспіни, а під ялинкою вже чекає ",
        en: "A holiday slot where Santa pays ×1000, trees trigger free spins, and under the tree you’ll find ",
      },
      preview: [
        ["SPORTSCAR", "WILD", "SUV", "SCATTER"],
        ["SCATTER", "SPORTSCAR", "HATCHBACK", "WILD"],
        ["WILD", "SUV", "SPORTSCAR", "FUEL"],
      ],
    },
    gameBlurb: {
      uk: "Санта, олені, сніговики й сніжинка-Wild на п’яти барабанах. Збери п’ять 🎅 — і лінія принесе ×1000!",
      en: "Santa, reindeer, snowmen and a snowflake Wild on five reels. Land five 🎅 and the line pays ×1000!",
    },
    confetti: ["#ffffff", "#bfe9ff", "#ff3b4e", "#ffd34d", "#35c26b"],
    bonusConfetti: ["#ffffff", "#dff4ff", "#9fdcff"],
    confettiShapes: ["❄️", "⭐"],
  },
};
