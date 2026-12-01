import type { SlotSymbol } from "@car-casino/slot-engine/browser";
import type { DashIconName } from "@/components/DashIcons";

/**
 * Тема — це «скін» гри: іконки, назви, фон, кольори й анімації.
 * Математика (стрічки, виплати, RTP, provably fair) однакова для всіх тем —
 * сервер теми не бачить, тож будь-який оберт перевіряється так само.
 */
export type Theme = "car" | "xmas" | "dash";
export const THEMES: Theme[] = ["car", "xmas", "dash"];
export const THEME_COOKIE = "theme";
export const DEFAULT_THEME: Theme = "car";
export const parseTheme = (v: string | undefined | null): Theme => (v === "xmas" || v === "dash" ? v : "car");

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
  /** Іконка бонусу біля назви фріспінів */
  bonusIcon: string;
  /**
   * emoji — для тексту (описи, підказки); icon — якщо задано, на барабанах і в таблиці
   * малюється SVG-іконка замість емодзі.
   */
  symbols: Record<SlotSymbol, { emoji: string; uk: string; en: string; icon?: DashIconName }>;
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
    bonusIcon: "🔥",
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
    bonusIcon: "❄️",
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
  dash: {
    id: "dash",
    icon: "⚠️",
    name: { uk: "Check Engine", en: "Check Engine" },
    logo: "⚠️",
    spinIcon: "🔧",
    gameName: "Check Engine",
    gameEmoji: "🔧",
    bonusName: { uk: "Гарантія", en: "Warranty" },
    bonusShout: { uk: "ГАРАНТІЯ!", en: "WARRANTY!" },
    bonusIcon: "🛡️",
    // Від найдешевшого «ремонту» до найдорожчого
    symbols: {
      WRENCH: { emoji: "💧", uk: "Омивайка", en: "Washer fluid", icon: "washer" },
      WHEEL: { emoji: "🛞", uk: "Тиск у шинах", en: "Tire pressure", icon: "tire" },
      FUEL: { emoji: "⛽", uk: "Мало пального", en: "Low fuel", icon: "fuel" },
      HATCHBACK: { emoji: "🔋", uk: "Акумулятор", en: "Battery", icon: "battery" },
      SUV: { emoji: "🌡️", uk: "Перегрів", en: "Overheating", icon: "temp" },
      SPORTSCAR: { emoji: "🔧", uk: "Check Engine", en: "Check Engine", icon: "engine" },
      WILD: { emoji: "⚠️", uk: "Аварійка (Wild)", en: "Hazard lights (Wild)", icon: "hazard" },
      SCATTER: { emoji: "🛡️", uk: "Гарантійний талон (Scatter)", en: "Warranty card (Scatter)", icon: "warranty" },
    },
    hero: {
      badge: { uk: "⚠️ На приладці щось загорілось…", en: "⚠️ Something just lit up on the dash…" },
      title1: { uk: "Загорівся Check Engine?", en: "Check Engine is on?" },
      title2: { uk: "Цього разу платять тобі.", en: "This time you get paid." },
      lead: {
        uk: "Слот, де кожна лампочка на приладці — це виграш, а не рахунок із СТО. Check Engine приносить ×1000, гарантійні талони запускають фріспіни, а на старті ти маєш ",
        en: "A slot where every warning light is a win, not a repair bill. Check Engine pays ×1000, warranty cards trigger free spins, and you start with ",
      },
      preview: [
        ["SPORTSCAR", "WILD", "SUV", "SCATTER"],
        ["SCATTER", "SPORTSCAR", "HATCHBACK", "WILD"],
        ["WILD", "SUV", "SPORTSCAR", "FUEL"],
      ],
    },
    gameBlurb: {
      uk: "Омивайка, тиск у шинах, перегрів і легендарний Check Engine. Збери п’ять — ×1000 на лінію і жодного походу на СТО!",
      en: "Washer fluid, tire pressure, overheating and the legendary Check Engine. Land five for ×1000 on a line — no trip to the mechanic!",
    },
    confetti: ["#ffb300", "#ff3b30", "#34c759", "#3aa0ff", "#ffffff"],
    bonusConfetti: ["#34c759", "#a7f3c0", "#ffffff"],
    confettiShapes: ["⚠️", "🔧"],
  },
};
