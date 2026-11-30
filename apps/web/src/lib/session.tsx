"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, ApiError, type Me, type Wallet } from "./api";

interface SessionState {
  me: Me | null;
  loading: boolean;
  refresh: () => Promise<void>;
  setWallet: (w: Partial<Wallet>) => void;
  logout: () => Promise<void>;
}

const SessionContext = createContext<SessionState | null>(null);

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [me, setMe] = useState<Me | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      setMe(await api<Me>("/auth/me"));
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) setMe(null);
      else throw e;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const setWallet = useCallback(
    (w: Partial<Wallet>) => setMe((m) => (m ? { ...m, wallet: { ...m.wallet, ...w } } : m)),
    [],
  );

  const logout = useCallback(async () => {
    await api("/auth/logout", { method: "POST" });
    setMe(null);
  }, []);

  return (
    <SessionContext.Provider value={{ me, loading, refresh, setWallet, logout }}>
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error("useSession must be used inside SessionProvider");
  return ctx;
}

export const formatChips = (n: number, loc = "en-US") => n.toLocaleString(loc);
