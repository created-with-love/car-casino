import type { SpinResult } from "@car-casino/slot-engine/browser";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public body?: unknown,
  ) {
    super(message);
  }
}

export async function api<T>(path: string, init?: RequestInit & { json?: unknown }): Promise<T> {
  const { json, ...rest } = init ?? {};
  const res = await fetch(`/api${path}`, {
    ...rest,
    method: rest.method ?? (json !== undefined ? "POST" : "GET"),
    headers: { ...(json !== undefined && { "Content-Type": "application/json" }), ...rest.headers },
    body: json !== undefined ? JSON.stringify(json) : rest.body,
    credentials: "same-origin",
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    const msg = body?.message;
    throw new ApiError(res.status, Array.isArray(msg) ? msg.join(", ") : (msg ?? res.statusText), body);
  }
  return body as T;
}

export interface Wallet {
  balance: number;
  freeSpins: number;
  freeSpinBet: number;
  nextDailyBonusAt: string | null;
}

export interface Me {
  user: { id: string; username: string };
  wallet: Wallet;
}

export interface Fairness {
  serverSeedHash: string;
  serverSeed: string | null;
  clientSeed: string;
  nonce: number;
}

export interface SpinResponse {
  betId: string;
  bet: number;
  freeSpin: boolean;
  payout: number;
  result: SpinResult;
  createdAt: string;
  fairness: Fairness;
  replayed: boolean;
  balance: number;
  freeSpins: number;
  freeSpinBet: number;
}

export type HistoryItem = Omit<SpinResponse, "replayed" | "balance" | "freeSpins" | "freeSpinBet">;
