"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { GoogleButton, GoogleSlotPlaceholder } from "@/components/auth/GoogleButton";
import { Turnstile } from "@/components/auth/Turnstile";
import { api, ApiError } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { useSession } from "@/lib/session";
import { useAuthConfig } from "@/lib/useAuthConfig";

export default function LoginPage() {
  const router = useRouter();
  const { refresh } = useSession();
  const { tr } = useI18n();
  const config = useAuthConfig();
  const [mode, setMode] = useState<"login" | "register">("register");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [captcha, setCaptcha] = useState<string | null>(null);
  // Токени Turnstile одноразові: після кожної невдалої спроби перемальовуємо віджет.
  const [captchaKey, setCaptchaKey] = useState(0);
  const needCaptcha = !!config?.turnstileSiteKey;
  const [googleDown, setGoogleDown] = useState(false);

  // Повернення з redirect-входу Google з помилкою
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("error") === "google") {
      setError(tr("Не вдалося увійти через Google. Спробуй ще раз.", "Google sign-in didn’t go through. Please try again."));
    }
  }, [tr]);

  async function done() {
    await refresh();
    router.push("/slots/car");
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (needCaptcha && !captcha) return setError(tr("Зачекай, поки завершиться перевірка на бота", "Hold on, the bot check isn’t finished yet"));
    setBusy(true);
    setError(null);
    try {
      await api(`/auth/${mode}`, { json: { username, password, captcha: captcha ?? undefined } });
      await done();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.status === 429
            ? tr("Забагато спроб. Зачекай хвилину", "Too many attempts. Wait a minute")
            : err.message
          : tr("Сервер недоступний", "The server is unavailable"),
      );
      setCaptcha(null);
      setCaptchaKey((k) => k + 1);
    } finally {
      setBusy(false);
    }
  }

  const input =
    "rounded-xl border border-white/15 bg-black/30 px-4 py-3 outline-none transition placeholder:text-neutral-500 focus:border-amber-400/70 focus:bg-black/40 focus:shadow-[0_0_0_3px_rgba(255,176,32,0.15)]";

  return (
    <main className="mx-auto flex max-w-md flex-col gap-6 px-4 py-12 sm:py-16">
      <div className="fade-up text-center">
        <div className="float-y mb-3 text-6xl">🏎️</div>
        <h1 className="font-display text-3xl">
          {mode === "register" ? tr("На старт!", "Ready, set, go!") : tr("З поверненням!", "Welcome back!")}
        </h1>
        <p className="mt-2 text-neutral-400">
          {mode === "register"
            ? tr("Створи акаунт і забери 10 000 фішок", "Create an account and grab 10,000 chips")
            : tr("Твої фішки вже чекають", "Your chips are waiting")}
        </p>
      </div>

      <div className="glass fade-up flex flex-col gap-5 rounded-3xl p-5 [animation-delay:100ms] sm:p-6">
        <div className="flex rounded-xl bg-black/30 p-1 text-sm" role="tablist">
          {(["register", "login"] as const).map((m) => (
            <button
              key={m}
              role="tab"
              aria-selected={mode === m}
              onClick={() => {
                setMode(m);
                setError(null);
              }}
              className={`flex-1 rounded-lg py-2 transition ${mode === m ? "bg-white/15 font-semibold text-white" : "text-neutral-400 hover:text-white"}`}
            >
              {m === "register" ? tr("Реєстрація", "Sign up") : tr("Вхід", "Sign in")}
            </button>
          ))}
        </div>

        {/* Поки конфіг вантажиться — тримаємо місце під кнопку Google, щоб форма не стрибала */}
        {!googleDown && (config === null || config.googleClientId) && (
          <>
            {config?.googleClientId ? (
              <GoogleButton clientId={config.googleClientId} onSuccess={done} onError={setError} onUnavailable={() => setGoogleDown(true)} />
            ) : (
              <div className="mx-auto h-[44px] w-full max-w-[400px]">
                <GoogleSlotPlaceholder label={tr("Продовжити з Google", "Continue with Google")} />
              </div>
            )}
            <div className="flex items-center gap-3 text-xs text-neutral-500">
              <span className="h-px flex-1 bg-white/10" />
              {tr("або", "or")}
              <span className="h-px flex-1 bg-white/10" />
            </div>
          </>
        )}

        <form onSubmit={submit} className="flex flex-col gap-3">
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder={tr("Ім’я (латиниця, 3–20)", "Username (3–20, latin letters)")}
            autoComplete="username"
            className={input}
          />
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={tr("Пароль (від 8 символів)", "Password (8+ characters)")}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            className={input}
          />
          {needCaptcha && <Turnstile key={captchaKey} siteKey={config!.turnstileSiteKey!} onToken={setCaptcha} />}
          {error && <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>}
          <button disabled={busy || (needCaptcha && !captcha)} className="btn-primary font-display mt-1 rounded-xl py-3 text-base disabled:opacity-50">
            {mode === "register" ? tr("Створити акаунт · +10 000 🪙", "Create account · +10,000 🪙") : tr("Увійти", "Sign in")}
          </button>
        </form>
      </div>
      <p className="text-center text-xs text-neutral-500">
        {tr("Фішки віртуальні: їх не можна купити, продати чи вивести.", "Chips are virtual: they can’t be bought, sold or withdrawn.")}
      </p>
    </main>
  );
}
