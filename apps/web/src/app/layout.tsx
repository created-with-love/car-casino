import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Russo_One } from "next/font/google";
import { Background } from "@/components/Background";
import { Header } from "@/components/Header";
import { ServerWake } from "@/components/ServerWake";
import { I18nProvider } from "@/lib/i18n";
import { getLang, getTr } from "@/lib/i18n-server";
import { SessionProvider } from "@/lib/session";
import { ToastProvider } from "@/lib/toast";
import { ThemeProvider } from "@/lib/theme";
import { getTheme } from "@/lib/theme-server";
import { THEME_CONFIG } from "@/lib/theme-shared";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin", "cyrillic"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const display = Russo_One({ variable: "--font-display", subsets: ["latin", "cyrillic"], weight: "400" });

export async function generateMetadata(): Promise<Metadata> {
  const { tr, lang } = await getTr();
  const cfg = THEME_CONFIG[await getTheme()];
  const hook = lang === "uk" ? cfg.hero.title2.uk : cfg.hero.title2.en;
  return {
    title: `Car Casino — ${cfg.gameName}: ${hook.replace(/\.$/, "")}`,
    description: tr(
      "Автомобільний слот на віртуальних фішках: 10 000 фішок на старті, фріспіни «Нітро» і чесні оберти. Без реальних грошей.",
      "A car-themed slot with virtual chips: 10,000 chips to start, Nitro free spins and provably fair results. No real money.",
    ),
  };
}

export const viewport: Viewport = { themeColor: "#07060d" };


export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const [lang, theme] = await Promise.all([getLang(), getTheme()]);
  return (
    <html lang={lang} data-theme={theme}>
      <body className={`${geistSans.variable} ${geistMono.variable} ${display.variable} antialiased`}>
        <Background theme={theme} />
        <I18nProvider initial={lang}>
          <ThemeProvider initial={theme}>
            <SessionProvider>
              <ToastProvider>
                <Header />
                {children}
                <ServerWake />
              </ToastProvider>
            </SessionProvider>
          </ThemeProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
