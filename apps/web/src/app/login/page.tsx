"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, ApiError } from "@/lib/api";
import { useSession } from "@/lib/session";

export default function LoginPage() {
  const router = useRouter();
  const { refresh } = useSession();
  const [mode, setMode] = useState<"login" | "register">("register");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api(`/auth/${mode}`, { json: { username, password } });
      await refresh();
      router.push("/slots/car");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Сервер недоступний");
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
            onClick={() => setMode(m)}
            className={`flex-1 rounded-lg py-2 ${mode === m ? "bg-white/10 font-semibold" : "text-neutral-400"}`}
          >
            {m === "register" ? "Реєстрація" : "Вхід"}
          </button>
        ))}
      </div>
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
        {error && <p className="text-sm text-red-400">{error}</p>}
        <button
          disabled={busy}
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
