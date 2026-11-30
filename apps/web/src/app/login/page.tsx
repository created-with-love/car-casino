"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { GoogleButton } from "@/components/auth/GoogleButton";
import { Turnstile } from "@/components/auth/Turnstile";
import { api, ApiError } from "@/lib/api";
import { useSession } from "@/lib/session";
import { useAuthConfig } from "@/lib/useAuthConfig";

export default function LoginPage() {
  const router = useRouter();
  const { refresh } = useSession();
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

  async function done() {
    await refresh();
    router.push("/slots/car");
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (needCaptcha && !captcha) return setError("Зачекай, поки завершиться перевірка на бота");
    setBusy(true);
    setError(null);
    try {
      await api(`/auth/${mode}`, { json: { username, password, captcha: captcha ?? undefined } });
      await done();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.status === 429
            ? "Забагато спроб. Зачекай хвилину"
            : err.message
          : "Сервер недоступний",
      );
      setCaptcha(null);
      setCaptchaKey((k) => k + 1);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex max-w-sm flex-col gap-6 px-4 py-16">
      <div className="flex rounded-xl bg-white/5 p-1 text-sm">
        {(["register", "login"] as const).map((m) => (
          <button
            key={m}
            onClick={() => {
              setMode(m);
              setError(null);
            }}
            className={`flex-1 rounded-lg py-2 ${mode === m ? "bg-white/10 font-semibold" : "text-neutral-400"}`}
          >
            {m === "register" ? "Реєстрація" : "Вхід"}
          </button>
        ))}
      </div>

      {config?.googleClientId && (
        <>
          <GoogleButton clientId={config.googleClientId} onSuccess={done} onError={setError} />
          <div className="flex items-center gap-3 text-xs text-neutral-500">
            <span className="h-px flex-1 bg-white/10" />
            або
            <span className="h-px flex-1 bg-white/10" />
          </div>
        </>
      )}

      <form onSubmit={submit} className="flex flex-col gap-3">
        <input
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder="Ім’я (латиниця, 3–20)"
          autoComplete="username"
          className="rounded-lg border border-white/15 bg-transparent px-3 py-2"
        />
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Пароль (від 8 символів)"
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          className="rounded-lg border border-white/15 bg-transparent px-3 py-2"
        />
        {needCaptcha && <Turnstile key={captchaKey} siteKey={config!.turnstileSiteKey!} onToken={setCaptcha} />}
        {error && <p className="text-sm text-red-400">{error}</p>}
        <button
          disabled={busy || (needCaptcha && !captcha)}
          className="rounded-lg bg-amber-500 py-2 font-semibold text-black disabled:opacity-50"
        >
          {mode === "register" ? "Створити акаунт і отримати 10 000 🪙" : "Увійти"}
        </button>
      </form>
      <p className="text-center text-xs text-neutral-500">
        Фішки віртуальні: їх не можна купити, продати чи вивести.
      </p>
    </main>
  );
}
