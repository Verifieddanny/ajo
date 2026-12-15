"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon, Logo, type IconName } from "@/components/Icon";
import { useWallet } from "@/components/WalletProvider";
import { fmtUsdc, short } from "@/lib/stellar";

export const BEADS = ["#F4A73B", "#3A3FD8", "#2C9C6A", "#F2684A", "#8A5CF6", "#0EA5B7", "#D9468F", "#6B8E23"];

export function beadColor(address: string) {
  let h = 0;
  for (const ch of address) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return BEADS[h % BEADS.length];
}

/** A member's bead: a colour from their address with a little ankara-style mark. */
export function Bead({ address, size = 32, ring }: { address: string; size?: number; ring?: string }) {
  const c = beadColor(address);
  const k = address.charCodeAt(5) % 3;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      className="shrink-0"
      style={{ filter: ring ? `drop-shadow(0 0 0 ${ring})` : undefined }}
      aria-hidden="true"
    >
      {ring && <circle cx="16" cy="16" r="15.5" fill="none" stroke={ring} strokeWidth="2" />}
      <circle cx="16" cy="16" r={ring ? 12.5 : 15} fill={c} />
      {k === 0 && <circle cx="16" cy="16" r="5" fill="none" stroke="#fff" strokeWidth="2" opacity=".85" />}
      {k === 1 && <path d="M9 16h14M16 9v14" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" opacity=".85" />}
      {k === 2 && (
        <>
          <circle cx="11.5" cy="16" r="2" fill="#fff" opacity=".85" />
          <circle cx="20.5" cy="16" r="2" fill="#fff" opacity=".85" />
        </>
      )}
    </svg>
  );
}

export function Who({ address, me }: { address: string; me?: string }) {
  return (
    <span className="inline-flex items-center gap-2">
      <Bead address={address} size={26} />
      <span className="font-mono text-[13px] text-ink-2">{short(address)}</span>
      {me === address && (
        <span className="rounded-full bg-ink px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-cream">
          you
        </span>
      )}
    </span>
  );
}

export function Btn({
  children,
  onClick,
  tone = "ink",
  icon,
  disabled,
  busy,
  className = "",
  type = "button",
}: {
  children: React.ReactNode;
  onClick?: () => void;
  tone?: "ink" | "indigo" | "marigold" | "ghost" | "leaf";
  icon?: IconName;
  disabled?: boolean;
  busy?: boolean;
  className?: string;
  type?: "button" | "submit";
}) {
  const tones = {
    ink: "bg-ink text-cream hover:bg-indigo",
    indigo: "bg-indigo text-white hover:bg-ink",
    marigold: "bg-marigold text-ink hover:bg-ink hover:text-cream",
    leaf: "bg-leaf text-white hover:bg-ink",
    ghost: "border border-line bg-paper text-ink hover:border-ink",
  };
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled || busy}
      className={`inline-flex items-center justify-center gap-2 rounded-full px-5 py-3 text-[14px] font-medium transition disabled:cursor-not-allowed disabled:opacity-45 ${tones[tone]} ${className}`}
    >
      {busy ? <Spinner /> : icon ? <Icon name={icon} size={17} /> : null}
      {children}
    </button>
  );
}

export function Spinner({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className="animate-spin" aria-hidden="true">
      <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2.5" opacity=".25" />
      <path d="M21 12a9 9 0 0 0-9-9" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const bg = /(^|\s)bg-(?!opacity)/.test(className) ? "" : "bg-paper";
  const border = /(^|\s)bg-ink/.test(className) ? "border-ink" : "border-line";
  return <div className={`rounded-[26px] border ${border} ${bg} ${className}`}>{children}</div>;
}

/** Ticking "in 1m 20s" / "due now" label for a unix timestamp (seconds). */
export function useCountdown(due?: number) {
  const [now, setNow] = useState(() => Math.floor(Date.now() / 1000));
  useEffect(() => {
    const t = setInterval(() => setNow(Math.floor(Date.now() / 1000)), 1000);
    return () => clearInterval(t);
  }, []);
  if (!due) return { left: 0, label: "" };
  const left = due - now;
  return { left, label: left <= 0 ? "due now" : `in ${fmtDuration(left)}` };
}

export function fmtDuration(s: number) {
  if (s >= 86400 * 2) return `${Math.round(s / 86400)} days`;
  if (s >= 3600) return `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m`;
  if (s >= 60) return s % 60 ? `${Math.floor(s / 60)}m ${s % 60}s` : `${s / 60} min`;
  return `${s}s`;
}

export function periodLabel(s: number) {
  if (s % 2_592_000 === 0) return s === 2_592_000 ? "monthly" : `every ${s / 2_592_000} months`;
  if (s % 604_800 === 0) return s === 604_800 ? "weekly" : `every ${s / 604_800} weeks`;
  if (s % 86_400 === 0) return s === 86_400 ? "daily" : `every ${s / 86_400} days`;
  return `every ${fmtDuration(s)}`;
}

export function TopBar() {
  const { wallet, balance, disconnect } = useWallet();
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-cream/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1240px] items-center justify-between gap-4 px-5 py-3.5 md:px-8">
        <div className="flex items-center gap-8">
          <Link href="/" className="flex items-center gap-2">
            <Logo size={28} />
            <span className="font-display text-[21px] font-semibold tracking-tight">ajo</span>
          </Link>
          <nav className="hidden gap-1 text-[14px] text-ink-2 sm:flex">
            <Link href="/app" className="rounded-full px-3.5 py-2 hover:bg-sand hover:text-ink">
              Circles
            </Link>
          </nav>
        </div>
        <div className="flex items-center gap-2">
          <span className="eyebrow hidden rounded-full bg-marigold-soft px-3 py-1.5 text-[10px] text-[#9a5f0b] sm:inline">
            Testnet
          </span>
          {wallet && (
            <div className="relative">
              <button
                onClick={() => setOpen((o) => !o)}
                className="flex items-center gap-2.5 rounded-full border border-line bg-paper py-1.5 pl-1.5 pr-3.5 text-[13px] transition hover:border-ink"
              >
                <Bead address={wallet.address} size={28} />
                <span className="hidden font-mono sm:inline">{short(wallet.address)}</span>
                <span className="font-semibold tabular">{balance === null ? "…" : `$${fmtUsdc(balance)}`}</span>
                <Icon name="chevron-down" size={14} />
              </button>
              {open && (
                <div className="absolute right-0 top-12 w-64 rounded-2xl border border-line bg-paper p-2 shadow-xl">
                  <div className="px-3 py-2 text-[12px] text-mute">
                    {wallet.kind === "guest" ? "Guest wallet (kept in this browser)" : "Varial wallet"}
                  </div>
                  <button
                    onClick={() => navigator.clipboard.writeText(wallet.address)}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-[14px] hover:bg-sand"
                  >
                    <Icon name="copy" size={16} /> Copy address
                  </button>
                  <button
                    onClick={() => {
                      setOpen(false);
                      disconnect();
                    }}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-[14px] text-coral hover:bg-coral-soft"
                  >
                    <Icon name="door" size={16} /> {wallet.kind === "guest" ? "Forget guest wallet" : "Disconnect"}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

export function Toasts() {
  const { toasts } = useWallet();
  return (
    <div className="pointer-events-none fixed bottom-5 right-5 z-50 flex w-[min(92vw,380px)] flex-col gap-2">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="pointer-events-auto flex gap-3 rounded-2xl border border-line bg-paper p-4 shadow-[0_20px_40px_-20px_rgba(27,23,20,.35)]"
          style={{ animation: "toast-in .5s cubic-bezier(.16,1,.3,1)" }}
        >
          <span
            className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
              t.kind === "ok" ? "bg-leaf-soft text-leaf" : t.kind === "error" ? "bg-coral-soft text-coral" : "bg-sand text-ink"
            }`}
          >
            {t.kind === "pending" ? <Spinner size={14} /> : <Icon name={t.kind === "ok" ? "check" : "close"} size={15} />}
          </span>
          <div className="min-w-0 flex-1">
            <div className="text-[14px] font-semibold">{t.title}</div>
            {t.body && <div className="mt-0.5 text-[13px] leading-snug text-ink-2">{t.body}</div>}
            {t.href && (
              <a
                href={t.href}
                target="_blank"
                rel="noreferrer"
                className="mt-1.5 inline-flex items-center gap-1 text-[12px] font-medium text-indigo hover:underline"
              >
                View transaction <Icon name="arrow-up-right" size={13} />
              </a>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
