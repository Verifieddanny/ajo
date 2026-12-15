"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/Icon";
import { useWallet } from "@/components/WalletProvider";
import { approveAutoDebit, createCircle, toUnits } from "@/lib/stellar";
import { Btn, fmtDuration } from "./bits";

const PERIODS = [
  { label: "Demo", sub: "2 min rounds", secs: 120 },
  { label: "Weekly", sub: "every 7 days", secs: 604_800 },
  { label: "Monthly", sub: "every 30 days", secs: 2_592_000 },
];

export function CreateCircle({ onClose }: { onClose: () => void }) {
  const { wallet, run, balance } = useWallet();
  const router = useRouter();
  const [name, setName] = useState("Balogun Traders");
  const [amount, setAmount] = useState(50);
  const [size, setSize] = useState(3);
  const [collateral, setCollateral] = useState(50);
  const [period, setPeriod] = useState(PERIODS[0].secs);
  const [step, setStep] = useState<0 | 1 | 2>(0);

  const pot = amount * size;
  const needed = collateral + amount * size;
  const short = balance !== null && balance < toUnits(collateral);
  const valid = name.trim().length > 0 && amount > 0 && size >= 2 && size <= 20 && collateral >= 0;

  async function submit() {
    if (!wallet || !valid) return;
    setStep(1);
    const created = await run("Create circle", () =>
      createCircle(wallet, { name: name.trim(), contribution: amount, collateral, size, periodSecs: period }),
    );
    if (!created) return setStep(0);
    setStep(2);
    await run("Allow auto-debit", () => approveAutoDebit(wallet, toUnits(amount * size)));
    router.push(`/app/circle/${created.value}`);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 p-0 backdrop-blur-sm sm:items-center sm:p-6" onClick={onClose}>
      <div
        className="rise-in max-h-[92svh] w-full max-w-[560px] overflow-y-auto rounded-t-[30px] bg-cream p-6 sm:rounded-[30px] sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between">
          <div>
            <div className="eyebrow text-mute">New circle</div>
            <h2 className="display mt-2 text-[40px]">Start a circle</h2>
          </div>
          <button onClick={onClose} className="rounded-full p-2 hover:bg-sand" aria-label="Close">
            <Icon name="close" size={20} />
          </button>
        </div>

        <label className="mt-7 block">
          <span className="eyebrow text-mute">Name</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value.slice(0, 40))}
            className="mt-2 w-full rounded-2xl border border-line bg-paper px-4 py-3.5 font-display text-[20px] font-semibold tracking-tight outline-none focus:border-ink"
          />
        </label>

        <div className="mt-4 grid grid-cols-2 gap-3">
          <NumberField label="Each round (USDC)" value={amount} onChange={setAmount} min={1} step={5} />
          <NumberField label="Members" value={size} onChange={(v) => setSize(Math.max(2, Math.min(20, v)))} min={2} max={20} />
        </div>
        <div className="mt-3">
          <NumberField
            label="Collateral each member locks (USDC)"
            value={collateral}
            onChange={setCollateral}
            min={0}
            step={5}
            hint="Covers a missed payment. One round's contribution is a good default."
          />
        </div>

        <div className="mt-5">
          <span className="eyebrow text-mute">How often</span>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {PERIODS.map((p) => (
              <button
                key={p.secs}
                onClick={() => setPeriod(p.secs)}
                className={`rounded-2xl border px-3 py-3 text-left transition ${
                  period === p.secs ? "border-ink bg-ink text-cream" : "border-line bg-paper hover:border-ink"
                }`}
              >
                <div className="text-[14px] font-semibold">{p.label}</div>
                <div className={`text-[12px] ${period === p.secs ? "text-cream/60" : "text-mute"}`}>{p.sub}</div>
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 rounded-[22px] bg-marigold-soft p-5">
          <div className="flex items-baseline justify-between">
            <span className="text-[14px] text-ink-2">Everyone receives once</span>
            <span className="display text-[34px] tabular">${pot.toLocaleString()}</span>
          </div>
          <div className="mt-3 text-[13px] leading-relaxed text-ink-2">
            {size} members pay ${amount} {period === 120 ? "every 2 minutes" : `every ${fmtDuration(period)}`}. The
            circle starts when all {size} seats fill, and the payout order is drawn on-chain then. You&apos;ll sign
            twice: once to create and lock your ${collateral} collateral, once to allow auto-debit of up to $
            {(amount * size).toLocaleString()}.
          </div>
        </div>

        {short && (
          <div className="mt-3 flex items-center gap-2 rounded-2xl bg-coral-soft px-4 py-3 text-[13px] text-[#a33d24]">
            <Icon name="drop" size={16} /> You need at least ${needed.toLocaleString()} USDC over the whole circle. Use the
            faucet first.
          </div>
        )}

        <Btn onClick={submit} busy={step > 0} disabled={!valid || !wallet} className="mt-6 w-full py-4 text-[15px]">
          {step === 1 ? "Creating circle…" : step === 2 ? "Allowing auto-debit…" : "Create circle"}
        </Btn>
      </div>
    </div>
  );
}

function NumberField({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  hint,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
  hint?: string;
}) {
  return (
    <label className="block">
      <span className="eyebrow text-mute">{label}</span>
      <div className="mt-2 flex items-center rounded-2xl border border-line bg-paper focus-within:border-ink">
        <button
          type="button"
          onClick={() => onChange(Math.max(min ?? 0, value - step))}
          className="px-4 py-3 text-ink-2 hover:text-ink"
          aria-label="Decrease"
        >
          −
        </button>
        <input
          type="number"
          value={value}
          min={min}
          max={max}
          onChange={(e) => onChange(Number(e.target.value))}
          className="w-full bg-transparent text-center font-display text-[22px] font-semibold tabular outline-none"
        />
        <button
          type="button"
          onClick={() => onChange(max !== undefined ? Math.min(max, value + step) : value + step)}
          className="px-4 py-3 text-ink-2 hover:text-ink"
          aria-label="Increase"
        >
          +
        </button>
      </div>
      {hint && <span className="mt-1.5 block text-[12px] text-mute">{hint}</span>}
    </label>
  );
}
