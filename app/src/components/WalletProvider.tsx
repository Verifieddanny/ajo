"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  connectFreighter,
  connectGuest,
  EXPLORER,
  forgetGuest,
  usdcBalance,
  xlmFunded,
  type Wallet,
} from "@/lib/stellar";

export interface Toast {
  id: number;
  kind: "pending" | "ok" | "error";
  title: string;
  body?: string;
  href?: string;
}

interface Ctx {
  wallet: Wallet | null;
  connecting: boolean;
  balance: bigint | null;
  connect: (kind: "freighter" | "guest") => Promise<void>;
  disconnect: () => void;
  refreshBalance: () => Promise<void>;
  toasts: Toast[];
  /** Runs a transaction with pending/ok/error toasts. Returns the result or null on failure. */
  run: <T>(title: string, fn: () => Promise<{ value: T; hash?: string }>) => Promise<{ value: T; hash?: string } | null>;
  notify: (t: Omit<Toast, "id">) => number;
}

const WalletCtx = createContext<Ctx | null>(null);
const KIND_KEY = "ajo.wallet.kind";

let toastId = 1;

function friendlyError(e: unknown): string {
  const msg = e instanceof Error ? e.message : String(e);
  const codes: Record<string, string> = {
    "#1": "That circle doesn't exist.",
    "#2": "Those circle settings aren't valid.",
    "#3": "This circle isn't open for joining any more.",
    "#4": "This circle isn't running.",
    "#5": "You're already in this circle.",
    "#6": "You're not a member of this circle.",
    "#7": "This circle is full.",
    "#8": "You've already paid this round.",
    "#9": "This round isn't due yet.",
    "#100": "The faucet gives at most 1,000 USDC at a time.",
  };
  const m = msg.match(/Error\(Contract, (#\d+)\)/);
  if (m && codes[m[1]]) return codes[m[1]];
  if (/balance is not sufficient|insufficient/i.test(msg)) return "Not enough USDC in this wallet. Use the faucet first.";
  if (/User declined|rejected/i.test(msg)) return "You declined the signature.";
  return msg.length > 160 ? msg.slice(0, 160) + "…" : msg;
}

export function WalletProvider({ children }: { children: React.ReactNode }) {
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [balance, setBalance] = useState<bigint | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);

  const notify = useCallback((t: Omit<Toast, "id">) => {
    const id = toastId++;
    setToasts((ts) => [...ts, { ...t, id }]);
    if (t.kind !== "pending") setTimeout(() => setToasts((ts) => ts.filter((x) => x.id !== id)), 7000);
    return id;
  }, []);

  const refreshBalance = useCallback(async () => {
    if (!wallet) return setBalance(null);
    try {
      setBalance(await usdcBalance(wallet.address));
    } catch {
      setBalance(0n);
    }
  }, [wallet]);

  const connect = useCallback(
    async (kind: "freighter" | "guest") => {
      setConnecting(true);
      try {
        const w = kind === "guest" ? await connectGuest() : await connectFreighter();
        if (!(await xlmFunded(w.address))) {
          await fetch(`https://friendbot.stellar.org/?addr=${w.address}`);
        }
        setWallet(w);
        localStorage.setItem(KIND_KEY, kind);
      } catch (e) {
        notify({ kind: "error", title: "Couldn't connect", body: friendlyError(e) });
      } finally {
        setConnecting(false);
      }
    },
    [notify],
  );

  const disconnect = useCallback(() => {
    if (wallet?.kind === "guest") forgetGuest();
    localStorage.removeItem(KIND_KEY);
    setWallet(null);
    setBalance(null);
  }, [wallet]);

  // Reconnect silently on reload.
  useEffect(() => {
    const kind = localStorage.getItem(KIND_KEY) as "freighter" | "guest" | null;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (kind) void connect(kind);
  }, [connect]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refreshBalance();
  }, [refreshBalance]);

  const run = useCallback(
    async <T,>(title: string, fn: () => Promise<{ value: T; hash?: string }>) => {
      const pid = notify({ kind: "pending", title, body: "Waiting for signature and confirmation…" });
      try {
        const res = await fn();
        setToasts((ts) => ts.filter((x) => x.id !== pid));
        notify({
          kind: "ok",
          title,
          body: "Confirmed on Stellar testnet.",
          href: res.hash ? `${EXPLORER}/tx/${res.hash}` : undefined,
        });
        void refreshBalance();
        return res;
      } catch (e) {
        setToasts((ts) => ts.filter((x) => x.id !== pid));
        notify({ kind: "error", title: `${title} failed`, body: friendlyError(e) });
        return null;
      }
    },
    [notify, refreshBalance],
  );

  return (
    <WalletCtx.Provider
      value={{ wallet, connecting, balance, connect, disconnect, refreshBalance, toasts, run, notify }}
    >
      {children}
    </WalletCtx.Provider>
  );
}

export function useWallet() {
  const c = useContext(WalletCtx);
  if (!c) throw new Error("useWallet must be used inside WalletProvider");
  return c;
}
