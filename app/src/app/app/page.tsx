"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/Icon";
import { useWallet } from "@/components/WalletProvider";
import { Connect } from "@/components/app/Connect";
import { CreateCircle } from "@/components/app/CreateCircle";
import { Bead, Btn, Card, periodLabel, useCountdown } from "@/components/app/bits";
import {
  allowance,
  faucet,
  fmtUsdc,
  getReputation,
  listCircles,
  Status,
  type Circle,
  type Reputation,
} from "@/lib/stellar";

type Tab = "mine" | "open" | "all";

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "E kaaro" : h < 16 ? "E kaasan" : "E kaale";
}

export default function Dashboard() {
  const { wallet, balance, run } = useWallet();
  const [circles, setCircles] = useState<Circle[] | null>(null);
  const [rep, setRep] = useState<Reputation | null>(null);
  const [allow, setAllow] = useState<bigint | null>(null);
  const [tab, setTab] = useState<Tab>("mine");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      setCircles(await listCircles());
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
    if (wallet) {
      getReputation(wallet.address).then(setRep).catch(() => {});
      allowance(wallet.address).then(setAllow).catch(() => {});
    }
  }, [wallet]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
    const t = setInterval(load, 15000);
    return () => clearInterval(t);
  }, [load]);

  const mine = useMemo(
    () => (circles ?? []).filter((c) => wallet && c.members.includes(wallet.address)),
    [circles, wallet],
  );
  const open = useMemo(
    () =>
      (circles ?? []).filter(
        (c) => (c.status as unknown as Status) === Status.Open && !(wallet && c.members.includes(wallet.address)),
      ),
    [circles, wallet],
  );
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (circles && mine.length === 0) setTab(open.length ? "open" : "all");
  }, [circles, mine.length, open.length]);

  if (!wallet) return <Connect />;

  const list = tab === "mine" ? mine : tab === "open" ? open : (circles ?? []);
  const low = balance !== null && balance < 100n * 10_000_000n;

  return (
    <div>
      <div className="rise-in flex flex-wrap items-end justify-between gap-6">
        <div>
          <div className="font-hand text-[28px] text-indigo">{greeting()},</div>
          <h1 className="display mt-1 text-[clamp(40px,5vw,68px)]">Your circles</h1>
        </div>
        <Btn icon="plus" onClick={() => setCreating(true)} className="py-3.5 pl-4 pr-6 text-[15px]">
          Start a circle
        </Btn>
      </div>

      <div className="mt-10 grid gap-4 md:grid-cols-3">
        <Card className="rise-in p-6 [animation-delay:.05s]">
          <div className="flex items-center justify-between">
            <span className="eyebrow text-mute">Wallet balance</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-leaf-soft text-leaf">
              <Icon name="wallet" size={18} />
            </span>
          </div>
          <div className="display mt-5 text-[44px] tabular">
            ${balance === null ? "…" : fmtUsdc(balance)}
          </div>
          <div className="mt-1 text-[13px] text-mute">Demo USDC on testnet</div>
          <Btn
            tone={low ? "marigold" : "ghost"}
            icon="drop"
            className="mt-5 w-full"
            onClick={() => run("Get 1,000 demo USDC", () => faucet(wallet))}
          >
            Get 1,000 demo USDC
          </Btn>
        </Card>

        <Card className="rise-in p-6 [animation-delay:.1s]">
          <div className="flex items-center justify-between">
            <span className="eyebrow text-mute">Auto-debit allowance</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-soft text-indigo">
              <Icon name="bolt" size={18} />
            </span>
          </div>
          <div className="display mt-5 text-[44px] tabular">${allow === null ? "…" : fmtUsdc(allow, 0)}</div>
          <div className="mt-1 text-[13px] leading-snug text-mute">
            The most Ajo can pull from your wallet for contributions. It can never take more, and you can lower it
            anytime.
          </div>
        </Card>

        <Card className="rise-in relative overflow-hidden bg-ink p-6 text-cream [animation-delay:.15s]">
          <div className="ankara absolute -right-16 -top-16 h-44 w-44 rounded-full opacity-25" />
          <div className="relative flex items-center justify-between">
            <span className="eyebrow text-cream/50">Your savings record</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-cream/10 text-marigold">
              <Icon name="star" size={18} />
            </span>
          </div>
          <div className="relative mt-5 grid grid-cols-3 gap-2">
            {[
              [rep?.completed ?? 0, "done"],
              [rep?.missed ?? 0, "missed"],
              [rep ? fmtUsdc(rep.contributed, 0) : 0, "saved"],
            ].map(([n, l]) => (
              <div key={String(l)}>
                <div className="display text-[36px] tabular">{String(n)}</div>
                <div className="eyebrow text-[10px] text-cream/50">{l}</div>
              </div>
            ))}
          </div>
          <div className="relative mt-4 text-[13px] text-cream/55">Read live from the contract. It follows your wallet.</div>
        </Card>
      </div>

      <div className="mt-14 flex flex-wrap items-center justify-between gap-4">
        <div className="flex gap-1 rounded-full border border-line bg-paper p-1">
          {(
            [
              ["mine", `Mine · ${mine.length}`],
              ["open", `Open to join · ${open.length}`],
              ["all", `All · ${circles?.length ?? 0}`],
            ] as [Tab, string][]
          ).map(([k, l]) => (
            <button
              key={k}
              onClick={() => setTab(k)}
              className={`rounded-full px-4 py-2 text-[14px] transition ${
                tab === k ? "bg-ink text-cream" : "text-ink-2 hover:text-ink"
              }`}
            >
              {l}
            </button>
          ))}
        </div>
        <button onClick={load} className="flex items-center gap-2 text-[13px] text-mute hover:text-ink">
          <Icon name="refresh" size={15} /> Refresh
        </button>
      </div>

      {error && (
        <div className="mt-6 rounded-2xl bg-coral-soft p-4 text-[14px] text-[#a33d24]">Couldn&apos;t load circles: {error}</div>
      )}

      <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {circles === null &&
          [0, 1, 2].map((i) => (
            <div key={i} className="h-[260px] animate-pulse rounded-[26px] bg-sand" />
          ))}
        {circles !== null && list.length === 0 && (
          <Card className="col-span-full flex flex-col items-center p-12 text-center">
            <Icon name="circle" size={40} className="text-marigold" />
            <div className="display mt-4 text-[28px]">
              {tab === "mine" ? "You're not in a circle yet" : "No open circles right now"}
            </div>
            <p className="mt-2 max-w-[380px] text-[15px] text-ink-2">
              Start one and share the link. It begins as soon as every seat is taken.
            </p>
            <Btn icon="plus" className="mt-6" onClick={() => setCreating(true)}>
              Start a circle
            </Btn>
          </Card>
        )}
        {list.map((c, i) => (
          <CircleCard key={c.id} circle={c} me={wallet.address} delay={i * 0.05} />
        ))}
      </div>

      {creating && <CreateCircle onClose={() => setCreating(false)} />}
    </div>
  );
}

function CircleCard({ circle: c, me, delay }: { circle: Circle; me: string; delay: number }) {
  const status = c.status as unknown as Status;
  const { left, label } = useCountdown(status === Status.Active ? Number(c.due) : undefined);
  const pill =
    status === Status.Open
      ? { t: `${c.members.length}/${c.size} joined`, cls: "bg-marigold-soft text-[#9a5f0b]" }
      : status === Status.Active
        ? { t: `Round ${c.round + 1}/${c.size}`, cls: "bg-indigo-soft text-indigo" }
        : { t: "Finished", cls: "bg-leaf-soft text-leaf" };
  const next = status === Status.Active ? (c.members[c.round] as string) : undefined;
  return (
    <Link
      href={`/app/circle/${c.id}`}
      className="rise-in group flex flex-col rounded-[26px] border border-line bg-paper p-6 transition duration-500 hover:-translate-y-1 hover:border-ink hover:shadow-[0_24px_40px_-28px_rgba(27,23,20,.5)]"
      style={{ animationDelay: `${delay}s` }}
    >
      <div className="flex items-center justify-between">
        <span className={`rounded-full px-3 py-1 text-[12px] font-medium ${pill.cls}`}>{pill.t}</span>
        <span className="font-mono text-[11px] text-mute">#{String(c.id).padStart(3, "0")}</span>
      </div>
      <div className="mt-6 font-display text-[26px] font-semibold leading-tight tracking-tight">{c.name}</div>
      <div className="mt-1 text-[14px] text-ink-2">
        ${fmtUsdc(c.contribution, 0)} {periodLabel(Number(c.period))} · pot ${fmtUsdc(c.contribution * BigInt(c.size), 0)}
      </div>
      <div className="mt-6 flex items-center justify-between">
        <div className="flex -space-x-2">
          {c.members.map((m) => (
            <span key={m} className="rounded-full ring-2 ring-paper">
              <Bead address={m} size={30} />
            </span>
          ))}
          {Array.from({ length: c.size - c.members.length }).map((_, i) => (
            <span key={i} className="h-[30px] w-[30px] rounded-full border-2 border-dashed border-line bg-cream" />
          ))}
        </div>
        {status === Status.Active && (
          <span className={`flex items-center gap-1.5 text-[13px] ${left <= 0 ? "text-coral" : "text-mute"}`}>
            <Icon name="clock" size={15} /> {label}
          </span>
        )}
      </div>
      {next && (
        <div className="mt-5 flex items-center gap-2 border-t border-line pt-4 text-[13px] text-ink-2">
          <Bead address={next} size={20} /> {next === me ? "Your turn this round" : "Up this round"}
          <Icon name="arrow-right" size={15} className="ml-auto transition group-hover:translate-x-1" />
        </div>
      )}
      {!next && (
        <div className="mt-5 flex items-center gap-2 border-t border-line pt-4 text-[13px] text-ink-2">
          {status === Status.Open ? (c.members.includes(me) ? "Waiting for members" : "Seats open") : "Every member paid out"}
          <Icon name="arrow-right" size={15} className="ml-auto transition group-hover:translate-x-1" />
        </div>
      )}
    </Link>
  );
}

