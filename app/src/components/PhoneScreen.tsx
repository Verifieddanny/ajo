"use client";

import { Icon, Logo } from "./Icon";

export type Scene = 0 | 1 | 2 | 3;

const members = [
  { n: "Bisi", c: "#F4A73B", img: "/images/sm/cut-mama.webp" },
  { n: "Tunde", c: "#3A3FD8", img: "/images/sm/cut-techie.webp" },
  { n: "Ngozi", c: "#2C9C6A", img: "/images/sm/cut-trader.webp" },
  { n: "Emeka", c: "#F2684A", img: "/images/sm/cut-tailor.webp" },
  { n: "Amara", c: "#8a5cf6", img: "/images/sm/cut-student.webp" },
];

function Avatar({ m, size = 30, ring }: { m: (typeof members)[number]; size?: number; ring?: boolean }) {
  return (
    <span
      className="relative inline-flex shrink-0 items-end justify-center overflow-hidden rounded-full"
      style={{
        width: size,
        height: size,
        background: m.c,
        boxShadow: ring ? `0 0 0 2px #fff, 0 0 0 4px ${m.c}` : "0 0 0 2px #fff",
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={m.img} alt="" className="h-[118%] w-auto max-w-none object-cover object-top" />
    </span>
  );
}

/**
 * A static rendering of the real Ajo app UI for the scroll story.
 * Designed at 320×700 and scaled by its parent.
 */
export function PhoneScreen({ scene }: { scene: Scene }) {
  return (
    <div className="relative h-[700px] w-[320px] overflow-hidden bg-cream font-sans text-ink">
      {/* status bar */}
      <div className="flex items-center justify-between px-7 pt-5 text-[12px] font-semibold">
        <span>9:41</span>
        <span className="flex gap-1">
          <span className="h-2.5 w-4 rounded-sm bg-ink" />
        </span>
      </div>
      <div className="flex items-center justify-between px-5 pt-5">
        <div className="flex items-center gap-2">
          <Logo size={22} />
          <span className="font-display text-[17px] font-semibold tracking-tight">ajo</span>
        </div>
        <span className="eyebrow rounded-full bg-sand px-2.5 py-1 text-[9px] text-ink-2">Testnet</span>
      </div>

      {[0, 1, 2, 3].map((s) => (
        <div
          key={s}
          className="absolute inset-x-0 top-[96px] px-5 transition-all duration-700"
          style={{
            opacity: scene === s ? 1 : 0,
            transform: `translateY(${scene === s ? 0 : scene > s ? -24 : 24}px)`,
            filter: scene === s ? "blur(0)" : "blur(8px)",
            transitionTimingFunction: "cubic-bezier(.16,1,.3,1)",
          }}
        >
          {s === 0 && <SceneCreate />}
          {s === 1 && <SceneJoin />}
          {s === 2 && <SceneDebit />}
          {s === 3 && <ScenePayout />}
        </div>
      ))}
    </div>
  );
}

function Field({ label, value, accent }: { label: string; value: string; accent?: string }) {
  return (
    <div className="rounded-2xl border border-line bg-paper px-4 py-3">
      <div className="eyebrow text-[9px] text-mute">{label}</div>
      <div className="mt-1 font-display text-[19px] font-semibold tracking-tight" style={{ color: accent }}>
        {value}
      </div>
    </div>
  );
}

function SceneCreate() {
  return (
    <div className="space-y-3">
      <div className="font-display text-[26px] font-semibold leading-[1.02] tracking-tight">
        Start a<br />
        circle
      </div>
      <Field label="Name" value="Balogun Traders" />
      <div className="grid grid-cols-2 gap-3">
        <Field label="Each week" value="$50" />
        <Field label="Members" value="5" />
      </div>
      <Field label="Collateral" value="$50 locked" accent="#3A3FD8" />
      <div className="rounded-2xl bg-marigold-soft px-4 py-3 text-[12px] leading-snug text-ink-2">
        Everyone gets <b className="text-ink">$250</b> once. The payout order is drawn on-chain when the circle fills.
      </div>
      <div className="flex items-center justify-center gap-2 rounded-full bg-ink py-3.5 text-[14px] font-semibold text-cream">
        Create circle <Icon name="arrow-right" size={16} />
      </div>
    </div>
  );
}

function SceneJoin() {
  return (
    <div className="space-y-4">
      <div className="font-display text-[26px] font-semibold leading-[1.02] tracking-tight">
        Balogun
        <br />
        Traders
      </div>
      <div className="eyebrow text-[9px] text-mute">4 of 5 joined</div>
      <div className="space-y-2">
        {members.slice(0, 4).map((m, i) => (
          <div key={m.n} className="flex items-center gap-3 rounded-2xl bg-paper px-3 py-2.5">
            <Avatar m={m} />
            <span className="text-[14px] font-medium">{m.n}</span>
            <span className="ml-auto flex items-center gap-1 text-[11px] text-leaf">
              <Icon name="shield" size={14} /> $50 locked
            </span>
            {i === 3 && <span className="sr-only">new</span>}
          </div>
        ))}
        <div className="flex items-center gap-3 rounded-2xl border border-dashed border-line px-3 py-2.5 text-mute">
          <span className="flex h-[30px] w-[30px] items-center justify-center rounded-full bg-sand">
            <Icon name="plus" size={14} />
          </span>
          <span className="text-[13px]">1 seat left</span>
        </div>
      </div>
      <div className="flex items-center justify-center gap-2 rounded-full bg-indigo py-3.5 text-[14px] font-semibold text-white">
        Copy invite link <Icon name="copy" size={16} />
      </div>
    </div>
  );
}

function SceneDebit() {
  return (
    <div className="space-y-4">
      <div className="eyebrow text-[9px] text-mute">Round 03 / 05 · due today</div>
      <div className="font-display text-[26px] font-semibold leading-[1.02] tracking-tight">
        Nobody had
        <br />
        to chase anyone
      </div>
      <div className="space-y-2">
        {members.map((m, i) => (
          <div key={m.n} className="flex items-center gap-3 rounded-2xl bg-paper px-3 py-2">
            <Avatar m={m} size={26} />
            <span className="text-[13px] font-medium">{m.n}</span>
            <span
              className="ml-auto rounded-full px-2 py-0.5 text-[10px] font-semibold"
              style={{
                background: i === 3 ? "#fde3dc" : "#dcf1e5",
                color: i === 3 ? "#b8442a" : "#1f7a52",
              }}
            >
              {i === 3 ? "from collateral" : "auto-debited"}
            </span>
          </div>
        ))}
      </div>
      <div className="flex items-center gap-2 rounded-2xl bg-ink px-4 py-3 text-cream">
        <Icon name="bolt" size={18} className="text-marigold" />
        <span className="text-[12px] leading-tight">Settled by a keeper in one transaction · 5s</span>
      </div>
    </div>
  );
}

function ScenePayout() {
  return (
    <div className="space-y-4 text-center">
      <div className="eyebrow pt-2 text-[9px] text-mute">Round 03 · your turn</div>
      <div className="relative mx-auto mt-2 flex h-36 w-36 items-center justify-center">
        <span className="absolute inset-0 rounded-full bg-marigold/30" style={{ animation: "pulse-ring 2.4s ease-out infinite" }} />
        <span className="absolute inset-3 rounded-full bg-marigold" />
        <span className="relative">
          <Avatar m={members[2]} size={96} />
        </span>
      </div>
      <div>
        <div className="font-display text-[44px] font-semibold leading-none tracking-tight tabular">$250.00</div>
        <div className="mt-2 text-[13px] text-ink-2">landed in Ngozi&apos;s wallet</div>
      </div>
      <div className="mx-auto flex w-fit items-center gap-2 rounded-full bg-leaf-soft px-3 py-1.5 text-[12px] font-medium text-leaf">
        <Icon name="star" size={14} /> 12 rounds on time
      </div>
      <div className="flex justify-center -space-x-2 pt-1">
        {members.map((m) => (
          <Avatar key={m.n} m={m} size={30} />
        ))}
      </div>
    </div>
  );
}

export { Avatar, members };
