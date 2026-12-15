"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Icon } from "@/components/Icon";
import { useWallet } from "@/components/WalletProvider";
import { Connect } from "@/components/app/Connect";
import { CircleRing } from "@/components/app/CircleRing";
import { Bead, Btn, Card, Who, fmtDuration, periodLabel, useCountdown } from "@/components/app/bits";
import {
  AJO_ID,
  EXPLORER,
  allowance,
  approveAutoDebit,
  contribute,
  fmtUsdc,
  getCircle,
  joinCircle,
  leaveCircle,
  mget,
  settle,
  Status,
  type Circle,
} from "@/lib/stellar";

export default function CirclePage() {
  const { id: idParam } = useParams<{ id: string }>();
  const id = Number(idParam);
  const { wallet, run, balance } = useWallet();
  const [c, setC] = useState<Circle | null>(null);
  const [allow, setAllow] = useState<bigint>(0n);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    try {
      setC(await getCircle(id));
      setErr(null);
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    }
    if (wallet) allowance(wallet.address).then(setAllow).catch(() => {});
  }, [id, wallet]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
    const t = setInterval(load, 8000);
    return () => clearInterval(t);
  }, [load]);

  const status = c ? (c.status as unknown as Status) : null;
  const { left, label } = useCountdown(c && status === Status.Active ? Number(c.due) : undefined);

  if (!wallet) return <Connect />;
  if (err && !c)
    return (
      <Card className="p-10 text-center">
        <div className="display text-[32px]">Circle #{idParam} not found</div>
        <Link href="/app" className="mt-4 inline-block text-indigo underline">
          Back to circles
        </Link>
      </Card>
    );
  if (!c) return <div className="h-[60vh] animate-pulse rounded-[30px] bg-sand" />;

  const me = wallet.address;
  const member = c.members.includes(me);
  const paidThisRound = mget<boolean>(c.paid, me) ?? false;
  const pot = c.contribution * BigInt(c.size);
  const roundsLeft = status === Status.Active ? c.size - c.round - (paidThisRound ? 1 : 0) : c.size;
  const allowanceNeeded = c.contribution * BigInt(Math.max(0, roundsLeft));
  const allowanceLow = member && status !== Status.Done && allow < c.contribution;
  const recipient = status === Status.Active ? (c.members[c.round] as string) : undefined;

  async function act(key: string, title: string, fn: () => Promise<{ value: unknown; hash?: string }>) {
    setBusy(key);
    await run(title, fn);
    setBusy(null);
    await load();
  }

  async function join() {
    if (!wallet || !c) return;
    setBusy("join");
    const ok = await run("Join circle", () => joinCircle(wallet, id));
    if (ok) await run("Allow auto-debit", () => approveAutoDebit(wallet, c.contribution * BigInt(c.size)));
    setBusy(null);
    await load();
  }

  const share = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div>
      <Link href="/app" className="inline-flex items-center gap-2 text-[14px] text-ink-2 hover:text-ink">
        <Icon name="arrow-right" size={15} className="rotate-180" /> All circles
      </Link>

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        {/* left: ring + header */}
        <Card className="rise-in relative overflow-hidden p-6 md:p-10 lg:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="eyebrow text-mute">
                Circle #{String(c.id).padStart(3, "0")} · {periodLabel(Number(c.period))}
              </div>
              <h1 className="display mt-3 text-[clamp(36px,4.4vw,60px)]">{c.name}</h1>
            </div>
            <StatusPill c={c} />
          </div>

          <div className="relative mx-auto mt-6 flex max-w-[360px] items-center justify-center">
            <CircleRing circle={c} me={me} size={360} />
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <div className="eyebrow text-mute">{status === Status.Done ? "Paid out" : "Pot each round"}</div>
              <div className="display mt-1 text-[48px] tabular">
                ${fmtUsdc(status === Status.Done ? c.paid_out : pot, 0)}
              </div>
              {status === Status.Active && (
                <div className={`mt-1 flex items-center gap-1.5 text-[13px] ${left <= 0 ? "text-coral" : "text-ink-2"}`}>
                  <Icon name="clock" size={14} /> Round {c.round + 1} {label}
                </div>
              )}
              {status === Status.Open && (
                <div className="mt-1 text-[13px] text-ink-2">
                  {c.size - c.members.length} seat{c.size - c.members.length === 1 ? "" : "s"} left
                </div>
              )}
            </div>
          </div>

          <div className="mt-8 grid grid-cols-3 gap-3 border-t border-line pt-6">
            <Stat label="Each round" value={`$${fmtUsdc(c.contribution, 0)}`} />
            <Stat label="Collateral" value={`$${fmtUsdc(c.collateral, 0)}`} />
            <Stat label="Members" value={`${c.members.length}/${c.size}`} />
          </div>
        </Card>

        {/* right: actions */}
        <div className="space-y-4 lg:col-span-5">
          <Card className="rise-in p-6 [animation-delay:.08s]">
            <div className="eyebrow text-mute">What you can do</div>

            {status === Status.Open && !member && (
              <ActionBlock
                title={`Join and lock $${fmtUsdc(c.collateral, 0)}`}
                body={`You'll sign twice: once to join and lock your collateral, once to let the contract auto-debit $${fmtUsdc(c.contribution, 0)} each round (up to $${fmtUsdc(pot, 0)} in total).`}
              >
                <Btn tone="indigo" icon="plus" busy={busy === "join"} onClick={join} className="w-full">
                  Join this circle
                </Btn>
                {balance !== null && balance < c.collateral && (
                  <p className="mt-2 text-[12px] text-coral">Get demo USDC from the faucet on the Circles page first.</p>
                )}
              </ActionBlock>
            )}

            {status === Status.Open && member && (
              <ActionBlock title="You're in" body="The circle starts the moment the last seat fills. Share the link with the people you save with.">
                <div className="grid gap-2">
                  <Btn icon={copied ? "check" : "copy"} onClick={share} className="w-full">
                    {copied ? "Link copied" : "Copy invite link"}
                  </Btn>
                  <Btn
                    tone="ghost"
                    icon="door"
                    busy={busy === "leave"}
                    onClick={() => act("leave", "Leave circle", () => leaveCircle(wallet, id))}
                    className="w-full"
                  >
                    Leave and get my collateral back
                  </Btn>
                </div>
              </ActionBlock>
            )}

            {status === Status.Active && (
              <>
                {member && (
                  <ActionBlock
                    title={paidThisRound ? "You've paid this round" : `Round ${c.round + 1} contribution`}
                    body={
                      paidThisRound
                        ? "Nothing to do until the next round."
                        : `If you do nothing, $${fmtUsdc(c.contribution, 0)} is auto-debited when the round settles. You can also pay now.`
                    }
                  >
                    {!paidThisRound && (
                      <Btn
                        tone="ghost"
                        icon="check"
                        busy={busy === "pay"}
                        onClick={() => act("pay", "Pay this round", () => contribute(wallet, id))}
                        className="w-full"
                      >
                        Pay ${fmtUsdc(c.contribution, 0)} now
                      </Btn>
                    )}
                  </ActionBlock>
                )}
                <ActionBlock
                  title={left <= 0 ? "This round is due" : `Settles ${label}`}
                  body={
                    left <= 0
                      ? "Anyone can settle it: the contract collects every payment and sends the pot to this round's member."
                      : `After that, anyone can settle it. No collector needed. Round length is ${fmtDuration(Number(c.period))}.`
                  }
                >
                  <Btn
                    tone={left <= 0 ? "marigold" : "ghost"}
                    icon="bolt"
                    disabled={left > 0}
                    busy={busy === "settle"}
                    onClick={() => act("settle", `Settle round ${c.round + 1}`, () => settle(wallet, id))}
                    className="w-full"
                  >
                    Settle round {c.round + 1}
                  </Btn>
                </ActionBlock>
              </>
            )}

            {status === Status.Done && (
              <ActionBlock
                title="This circle is finished"
                body="Every member was paid out once and all remaining collateral went back. The result is on each member's savings record."
              />
            )}

            {allowanceLow && (
              <ActionBlock
                title="Auto-debit is off"
                body={`Your allowance is $${fmtUsdc(allow, 0)}. Without it, missed rounds come out of your collateral and count against your record.`}
              >
                <Btn
                  tone="indigo"
                  icon="bolt"
                  busy={busy === "approve"}
                  onClick={() => act("approve", "Allow auto-debit", () => approveAutoDebit(wallet, allowanceNeeded))}
                  className="w-full"
                >
                  Allow ${fmtUsdc(allowanceNeeded, 0)} auto-debit
                </Btn>
              </ActionBlock>
            )}
          </Card>

          {recipient && (
            <Card className="rise-in flex items-center gap-4 bg-marigold-soft p-5 [animation-delay:.12s]">
              <Bead address={recipient} size={44} />
              <div>
                <div className="eyebrow text-[#9a5f0b]">Up this round</div>
                <div className="mt-1 text-[15px] font-semibold">
                  {recipient === me ? "You get the pot" : <span className="font-mono">{recipient.slice(0, 6)}…{recipient.slice(-4)}</span>}
                </div>
              </div>
              <div className="display ml-auto text-[28px] tabular">${fmtUsdc(pot, 0)}</div>
            </Card>
          )}

          <a
            href={`${EXPLORER}/contract/${AJO_ID}`}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-between rounded-2xl border border-line px-5 py-3.5 text-[13px] text-ink-2 transition hover:border-ink hover:text-ink"
          >
            See the contract on Stellar Expert <Icon name="arrow-up-right" size={15} />
          </a>
        </div>
      </div>

      {/* members + schedule */}
      <Card className="rise-in mt-6 overflow-hidden [animation-delay:.16s]">
        <div className="flex items-center justify-between px-6 pt-6 md:px-8">
          <h2 className="font-display text-[24px] font-semibold tracking-tight">
            {status === Status.Open ? "Members" : "Payout order"}
          </h2>
          {status !== Status.Open && <span className="eyebrow text-mute">drawn on-chain</span>}
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-[14px]">
            <thead>
              <tr className="eyebrow border-y border-line text-[10px] text-mute">
                <th className="px-6 py-3 font-normal md:px-8">{status === Status.Open ? "Seat" : "Round"}</th>
                <th className="px-3 py-3 font-normal">Member</th>
                <th className="px-3 py-3 font-normal">This round</th>
                <th className="px-3 py-3 font-normal">Collateral</th>
                <th className="px-3 py-3 font-normal">Missed</th>
                <th className="px-6 py-3 text-right font-normal md:px-8">Payout</th>
              </tr>
            </thead>
            <tbody>
              {c.members.map((m, i) => {
                const mm = m as string;
                const paid = mget<boolean>(c.paid, mm) ?? false;
                const locked = BigInt(mget<bigint>(c.locked, mm) ?? 0n);
                const missed = mget<number>(c.missed, mm) ?? 0;
                const payout =
                  status === Status.Done || (status === Status.Active && i < c.round)
                    ? { t: "Paid out", cls: "bg-leaf-soft text-leaf" }
                    : status === Status.Active && i === c.round
                      ? { t: "This round", cls: "bg-marigold-soft text-[#9a5f0b]" }
                      : status === Status.Active
                        ? { t: "Upcoming", cls: "bg-sand text-ink-2" }
                        : { t: "Order drawn at start", cls: "bg-sand text-mute" };
                return (
                  <tr key={mm} className="border-b border-line/70 last:border-0">
                    <td className="px-6 py-4 font-mono text-[13px] text-mute md:px-8">{String(i + 1).padStart(2, "0")}</td>
                    <td className="px-3 py-4">
                      <Who address={mm} me={me} />
                    </td>
                    <td className="px-3 py-4">
                      {status === Status.Active ? (
                        paid ? (
                          <span className="inline-flex items-center gap-1 text-leaf">
                            <Icon name="check" size={15} /> Paid
                          </span>
                        ) : (
                          <span className="text-mute">Auto-debit at settle</span>
                        )
                      ) : (
                        <span className="text-mute">–</span>
                      )}
                    </td>
                    <td className="px-3 py-4 tabular">${fmtUsdc(locked, 0)}</td>
                    <td className={`px-3 py-4 tabular ${missed ? "text-coral" : "text-mute"}`}>{missed}</td>
                    <td className="px-6 py-4 text-right md:px-8">
                      <span className={`rounded-full px-2.5 py-1 text-[12px] font-medium ${payout.cls}`}>{payout.t}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

function StatusPill({ c }: { c: Circle }) {
  const s = c.status as unknown as Status;
  const m =
    s === Status.Open
      ? ["Gathering members", "bg-marigold-soft text-[#9a5f0b]"]
      : s === Status.Active
        ? ["Running", "bg-indigo-soft text-indigo"]
        : ["Finished", "bg-leaf-soft text-leaf"];
  return (
    <span className={`flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[13px] font-medium ${m[1]}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" /> {m[0]}
    </span>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="eyebrow text-[10px] text-mute">{label}</div>
      <div className="mt-1 font-display text-[24px] font-semibold tabular tracking-tight">{value}</div>
    </div>
  );
}

function ActionBlock({ title, body, children }: { title: string; body: string; children?: React.ReactNode }) {
  return (
    <div className="mt-5 border-t border-line pt-5 first-of-type:border-0 first-of-type:pt-0">
      <div className="text-[16px] font-semibold">{title}</div>
      <p className="mt-1 text-[14px] leading-relaxed text-ink-2">{body}</p>
      {children && <div className="mt-4">{children}</div>}
    </div>
  );
}
