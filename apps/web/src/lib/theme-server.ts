import { cookies } from "next/headers";
import { parseTheme, THEME_CONFIG, THEME_COOKIE, type Theme } from "./theme-shared";

export async function getTheme(): Promise<Theme> {
  return parseTheme((await cookies()).get(THEME_COOKIE)?.value);
}

export async function getThemeConfig() {
  return THEME_CONFIG[await getTheme()];
}
