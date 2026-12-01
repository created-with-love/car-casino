/**
 * Лампочки приладової панелі для теми «Check Engine». Емодзі для них немає, тож це SVG.
 * Колір — через currentColor, світіння — drop-shadow; розмір 1em, як у емодзі-символів.
 * Без хуків — працює і в серверних компонентах.
 */

export type DashIconName = "washer" | "tire" | "fuel" | "battery" | "temp" | "engine" | "hazard" | "warranty";

/** Колір «лампочки» як на справжньому щитку: синя/бурштинова/червона/зелена. */
export const DASH_COLORS: Record<DashIconName, string> = {
  washer: "#3aa0ff",
  tire: "#ffb300",
  fuel: "#ffb300",
  battery: "#ff3b30",
  temp: "#ff3b30",
  engine: "#ffb300",
  hazard: "#ff3b30",
  warranty: "#34c759",
};

const S = { fill: "none", stroke: "currentColor", strokeWidth: 3.2, strokeLinecap: "round", strokeLinejoin: "round" } as const;

function Paths({ name }: { name: DashIconName }) {
  switch (name) {
    case "washer": // лобове скло з бризками омивача
      return (
        <>
          <path {...S} d="M8 34 Q24 16 40 34 L36 40 H12 Z" />
          <path {...S} d="M24 33 V24" />
          <path {...S} strokeDasharray="0.5 4.5" d="M24 22 Q17 13 12 8 M24 22 Q24 13 24 6 M24 22 Q31 13 36 8" />
        </>
      );
    case "tire": // перетин шини з «!» — тиск у шинах
      return (
        <>
          <path {...S} d="M12 12 C6 20 6 30 11 38 H37 C42 30 42 20 36 12" />
          <path {...S} d="M10 42 l3 -4 M18 42 l2 -4 M30 42 l-2 -4 M38 42 l-3 -4" />
          <path {...S} d="M24 16 V28" />
          <circle cx="24" cy="33.5" r="2" fill="currentColor" />
        </>
      );
    case "fuel": // заправна колонка
      return (
        <>
          <rect {...S} x="9" y="8" width="18" height="32" rx="2" />
          <path {...S} d="M12 16 H24" />
          <path {...S} d="M27 18 H32 L37 23 V35 a2.5 2.5 0 0 1 -5 0 V28 H27" />
          <path {...S} d="M6 40 H30" />
        </>
      );
    case "battery": // акумулятор з клемами
      return (
        <>
          <rect {...S} x="6" y="14" width="36" height="24" rx="2" />
          <path {...S} d="M12 14 V10 H18 V14 M30 14 V10 H36 V14" />
          <path {...S} d="M12 26 H19 M15.5 22.5 V29.5 M29 26 H36" />
        </>
      );
    case "temp": // термометр над хвилями — перегрів
      return (
        <>
          <path {...S} d="M24 6 V26" />
          <circle {...S} cx="24" cy="30" r="5" />
          <path {...S} d="M24 12 H30 M24 18 H30" />
          <path {...S} d="M6 40 q3 -3 6 0 t6 0 t6 0 t6 0 t6 0 t6 0" />
        </>
      );
    case "engine": // класичний силует двигуна — Check Engine
      return (
        <path
          {...S}
          d="M14 14 H24 M19 14 V18 M10 18 H30 L34 22 H38 V18 H42 V34 H38 V30 H34 L31 34 H14 L10 30 H6 V24 H10 Z"
        />
      );
    case "hazard": // аварійка: подвійний трикутник
      return (
        <>
          <path {...S} d="M24 5 L44 40 H4 Z" />
          <path {...S} strokeWidth={2.6} d="M24 17 L34 34 H14 Z" />
        </>
      );
    case "warranty": // гарантійний щит із галочкою
      return (
        <>
          <path {...S} d="M24 5 L40 11 V23 C40 33 33 40 24 44 C15 40 8 33 8 23 V11 Z" />
          <path {...S} d="M16 24 L22 30 L32 18" />
        </>
      );
  }
}

/** Іконка-лампочка. `lit` — додає світіння, як у ввімкненої лампи. */
export function DashIcon({ name, lit = true, className = "" }: { name: DashIconName; lit?: boolean; className?: string }) {
  const color = DASH_COLORS[name];
  return (
    <svg
      viewBox="0 0 48 48"
      width="1em"
      height="1em"
      aria-hidden
      className={`inline-block align-[-0.15em] ${className}`}
      style={{ color, filter: lit ? `drop-shadow(0 0 0.08em ${color}) drop-shadow(0 0 0.22em ${color}99)` : undefined }}
    >
      <Paths name={name} />
    </svg>
  );
}
