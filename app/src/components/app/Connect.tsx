"use client";

import Image from "next/image";
import { Icon } from "@/components/Icon";
import { useWallet } from "@/components/WalletProvider";
import { Spinner } from "./bits";

/** Shown when no wallet is connected: Varial (formerly Freighter), or a one-click guest wallet for trying it out. */
export function Connect() {
  const { connect, connecting } = useWallet();
  return (
    <div className="grid items-center gap-10 md:grid-cols-2">
      <div className="rise-in">
        <div className="eyebrow text-leaf">Stellar testnet</div>
        <h1 className="display mt-4 text-[clamp(44px,6vw,84px)]">
          Pull up a<br />
          chair.
        </h1>
        <p className="mt-5 max-w-[440px] text-[17px] leading-relaxed text-ink-2">
          Connect a wallet to start or join a circle. Everything here runs on Stellar testnet with demo USDC, so nothing
          real is at stake.
        </p>
        <div className="mt-8 grid max-w-[460px] gap-3">
          <button
            onClick={() => connect("guest")}
            disabled={connecting}
            className="group flex items-center gap-4 rounded-[22px] bg-ink p-4 pr-5 text-left text-cream transition hover:bg-indigo disabled:opacity-60"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-marigold text-ink">
              {connecting ? <Spinner size={20} /> : <Icon name="spark" size={24} />}
            </span>
            <span className="flex-1">
              <span className="block text-[16px] font-semibold">Try it instantly</span>
              <span className="block text-[13px] text-cream/60">A guest wallet in this browser, funded for you</span>
            </span>
            <Icon name="arrow-right" size={18} className="transition group-hover:translate-x-1" />
          </button>
          <button
            onClick={() => connect("freighter")}
            disabled={connecting}
            className="group flex items-center gap-4 rounded-[22px] border border-line bg-paper p-4 pr-5 text-left transition hover:border-ink disabled:opacity-60"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-soft text-indigo">
              <Icon name="wallet" size={24} />
            </span>
            <span className="flex-1">
              <span className="block text-[16px] font-semibold">Connect Varial</span>
              <span className="block text-[13px] text-mute">Formerly Freighter · set it to Testnet first</span>
            </span>
            <Icon name="arrow-right" size={18} className="transition group-hover:translate-x-1" />
          </button>
        </div>
      </div>
      <div className="relative mx-auto aspect-square w-full max-w-[520px]">
        <svg width="0" height="0" className="absolute" aria-hidden="true">
          {["#F4A73B", "#3A3FD8", "#2C9C6A", "#F2684A"].map((c) => (
            <filter key={c} id={`ol-${c.slice(1)}`} x="-10%" y="-10%" width="120%" height="120%" colorInterpolationFilters="sRGB">
              <feComponentTransfer in="SourceAlpha" result="a">
                <feFuncA type="discrete" tableValues="0 0 0 1 1 1" />
              </feComponentTransfer>
              <feGaussianBlur in="a" stdDeviation="1" result="s" />
              <feComponentTransfer in="s" result="t">
                <feFuncA type="discrete" tableValues="0 1" />
              </feComponentTransfer>
              <feMorphology in="t" operator="dilate" radius="3" result="d" />
              <feGaussianBlur in="d" stdDeviation=".6" result="ds" />
              <feFlood floodColor={c} />
              <feComposite in2="ds" operator="in" result="o" />
              <feDropShadow in="o" dx="0" dy="10" stdDeviation="8" floodColor="#1b1714" floodOpacity=".14" result="os" />
              <feMerge>
                <feMergeNode in="os" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          ))}
        </svg>
        <div className="absolute inset-[6%] rounded-full bg-marigold/30" />
        <div className="ankara absolute inset-[14%] rounded-full opacity-90" />
        <div className="absolute inset-[22%] rounded-full bg-cream" />
        {[
          ["/images/cut-mama.webp", "left-[2%] top-[4%]", "-rotate-6", "#F4A73B"],
          ["/images/cut-techie.webp", "right-[0%] top-[10%]", "rotate-6", "#3A3FD8"],
          ["/images/cut-student.webp", "left-[8%] bottom-[2%]", "rotate-3", "#2C9C6A"],
          ["/images/cut-tailor.webp", "right-[6%] bottom-[0%]", "-rotate-3", "#F2684A"],
        ].map(([src, pos, rot, color], i) => (
          <div
            key={src}
            className={`rise-in absolute w-[36%] ${pos} ${rot}`}
            style={{ animationDelay: `${0.15 + i * 0.1}s` }}
          >
            <Image src={src} alt="" width={400} height={500} className="w-full" style={{ filter: `url(#ol-${color.slice(1)})` }} />
          </div>
        ))}
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-center">
          <div className="font-hand text-[30px] font-bold text-indigo">your seat</div>
          <div className="font-hand text-[22px] text-ink-2">is waiting</div>
        </div>
      </div>
    </div>
  );
}
