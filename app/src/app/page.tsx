"use client";

import Image from "next/image";
import Link from "next/link";
import { useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Icon, Logo, type IconName } from "@/components/Icon";
import { BlurWords, FadeUp } from "@/components/Reveal";
import { PhoneScreen, type Scene } from "@/components/PhoneScreen";
import { SmoothScroll } from "@/components/SmoothScroll";
import { Sticker } from "@/components/Sticker";
import { AJO_ID, EXPLORER, USDC_ID } from "@/lib/config";

gsap.registerPlugin(ScrollTrigger);

/* ------------------------------------------------------------------ shapes */

/** Hand-drawn arrow for the handwritten notes. */
function Squiggle({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 60" className={className} fill="none" aria-hidden="true">
      <path
        d="M4 10c22-6 44 0 56 14s20 26 44 22"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path d="M96 38l10 8-12 4" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/* ------------------------------------------------------------------ nav */

function Nav() {
  return (
    <header className="fixed inset-x-0 top-0 z-50">
      <div className="mx-auto flex max-w-[1320px] items-center justify-between px-5 py-4 md:px-8">
        <Link href="/" className="flex items-center gap-2 rounded-full bg-cream/80 py-1.5 pl-2 pr-4 text-ink backdrop-blur-md">
          <Logo size={30} />
          <span className="font-display text-[22px] font-semibold tracking-tight">ajo</span>
        </Link>
        <nav className="hidden items-center gap-1 rounded-full border border-line/70 bg-cream/70 p-1 text-[14px] text-ink-2 backdrop-blur-md md:flex">
          {[
            ["How it works", "#how"],
            ["Safety", "#safety"],
            ["Your record", "#record"],
          ].map(([l, h]) => (
            <a key={h} href={h} className="rounded-full px-4 py-2 transition hover:bg-sand hover:text-ink">
              {l}
            </a>
          ))}
        </nav>
        <Link
          href="/app"
          className="group flex items-center gap-2 rounded-full bg-ink py-2 pl-5 pr-2 text-[14px] font-medium text-cream transition hover:bg-indigo"
        >
          Open app
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-cream text-ink transition group-hover:rotate-[-45deg]">
            <Icon name="arrow-right" size={15} />
          </span>
        </Link>
      </div>
    </header>
  );
}

/* ------------------------------------------------------------------ hero */

const stickers = [
  { src: "/images/cut-mama.webp", blob: "#F4A73B", cls: "left-[2%] top-[14%] w-[15vw] max-w-[210px]", r: -6, depth: 0.5 },
  { src: "/images/cut-techie.webp", blob: "#3A3FD8", cls: "right-[3%] top-[11%] w-[14vw] max-w-[200px]", r: 5, depth: 0.8 },
  { src: "/images/cut-trader.webp", blob: "#2C9C6A", cls: "left-[7%] bottom-[2%] w-[16vw] max-w-[230px]", r: 4, depth: 1.1 },
  { src: "/images/cut-tailor.webp", blob: "#F2684A", cls: "right-[8%] bottom-[0%] w-[14vw] max-w-[200px]", r: -4, depth: 0.65 },
  { src: "/images/cut-student.webp", blob: "#c9b6f7", cls: "right-[24%] top-[3%] w-[9vw] max-w-[130px] hidden lg:block", r: 8, depth: 1.3 },
];

function Bubble({
  who,
  text,
  time,
  color,
  className = "",
}: {
  who: string;
  text: string;
  time: string;
  color: string;
  className?: string;
}) {
  return (
    <div
      className={`flex items-start gap-2.5 rounded-[18px] bg-paper/95 px-3.5 py-2.5 shadow-[0_10px_30px_-12px_rgba(27,23,20,.25)] ring-1 ring-line/60 backdrop-blur ${className}`}
    >
      <span className="mt-0.5 h-7 w-7 shrink-0 rounded-full" style={{ background: color }} />
      <div className="min-w-0">
        <div className="flex items-center gap-2 text-[12px] font-semibold text-ink">
          {who} <span className="font-normal text-mute">{time}</span>
        </div>
        <div className="text-[13px] leading-snug text-ink-2">{text}</div>
      </div>
    </div>
  );
}

function Hero() {
  const root = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from(".sticker", {
        scale: 0.4,
        opacity: 0,
        rotate: (i) => (i % 2 ? 20 : -20),
        duration: 1.4,
        ease: "back.out(1.6)",
        stagger: 0.09,
        delay: 0.35,
      });
      gsap.from(".bubble", { y: 30, opacity: 0, duration: 1, ease: "expo.out", stagger: 0.25, delay: 1.2 });
      gsap.from(".hero-fade", { y: 24, opacity: 0, duration: 1.2, ease: "expo.out", stagger: 0.1, delay: 0.8 });
      gsap.utils.toArray<HTMLElement>(".sticker").forEach((el) => {
        const depth = Number(el.dataset.depth ?? 1);
        gsap.to(el, {
          yPercent: -40 * depth,
          ease: "none",
          scrollTrigger: { trigger: root.current, start: "top top", end: "bottom top", scrub: true },
        });
      });
      gsap.to(".hero-copy", {
        yPercent: 30,
        opacity: 0.2,
        ease: "none",
        scrollTrigger: { trigger: root.current, start: "top top", end: "bottom top", scrub: true },
      });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={root} className="grain relative min-h-[100svh] overflow-hidden pt-28">
      {/* aurora */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-[10%] top-[8%] h-[46vw] w-[46vw] rounded-full bg-marigold/25 blur-[120px]" />
        <div className="absolute right-[5%] top-[30%] h-[40vw] w-[40vw] rounded-full bg-indigo/15 blur-[120px]" />
        <div className="absolute bottom-[-10%] left-[35%] h-[36vw] w-[36vw] rounded-full bg-leaf/15 blur-[120px]" />
      </div>

      {stickers.map((s, i) => (
        <div
          key={s.src}
          data-depth={s.depth}
          className={`sticker absolute z-10 hidden md:block ${s.cls}`}
          style={{ ["--r" as string]: `${s.r}deg` }}
        >
          <div className="floaty relative" style={{ animationDelay: `${i * -1.3}s` }}>
            <Sticker src={s.src} color={s.blob} priority sizes="(max-width: 767px) 1px, 220px" />
          </div>
        </div>
      ))}

      <div className="hero-copy relative z-20 mx-auto flex max-w-[1180px] flex-col items-center px-5 pt-[6vh] text-center md:pt-[10vh]">
        <div className="hero-fade eyebrow mb-6 flex items-center gap-2 rounded-full border border-line bg-paper/70 px-3 py-1.5 text-ink-2 backdrop-blur">
          <span className="h-1.5 w-1.5 rounded-full bg-leaf" /> Rotating savings, on Stellar
        </div>
        <BlurWords
          as="h1"
          onLoad
          delay={0.15}
          text={"Save together.\nNobody holds the money."}
          accent={{ "Nobody": "#3A3FD8" }}
          className="display text-[clamp(44px,7vw,104px)] text-ink"
        />
        <p className="hero-fade mt-7 max-w-[600px] text-[clamp(16px,1.4vw,19px)] leading-relaxed text-ink-2">
          The ajo your mum ran with her market friends, rebuilt so the pot sits in a contract, not in somebody&apos;s
          handbag. Contributions auto-debit in USDC, collateral covers anyone who misses, and everyone gets paid on
          their turn.
        </p>
        <div className="hero-fade mt-9 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/app"
            className="group flex items-center gap-3 rounded-full bg-ink py-3 pl-6 pr-3 text-[15px] font-medium text-cream transition hover:bg-indigo"
          >
            Start a circle
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-marigold text-ink transition group-hover:translate-x-0.5">
              <Icon name="arrow-right" size={16} />
            </span>
          </Link>
          <a
            href="#how"
            className="rounded-full border border-line bg-paper/70 px-6 py-3.5 text-[15px] font-medium text-ink backdrop-blur transition hover:border-ink"
          >
            See how it works
          </a>
        </div>
        <div className="hero-fade relative mt-10 hidden items-center gap-2 text-indigo md:flex">
          <span className="font-hand text-[26px] font-medium -rotate-2">no more &ldquo;I go pay you tomorrow&rdquo;</span>
          <Squiggle className="h-10 w-20 -scale-y-100 rotate-12" />
        </div>
      </div>

      <Bubble
        who="Mama Bisi"
        time="now"
        color="#F4A73B"
        text="Ajo don pay me o! $250 landed 🎉"
        className="bubble absolute left-[3%] top-[47%] z-20 hidden max-w-[230px] -rotate-2 xl:flex"
      />
      <Bubble
        who="Tunde"
        time="2m"
        color="#3A3FD8"
        text="Wait, it debited me automatically? Nice."
        className="bubble absolute right-[2.5%] top-[64%] z-20 hidden max-w-[230px] rotate-2 xl:flex"
      />

      {/* mobile sticker row */}
      <div className="relative z-10 mt-12 flex justify-center gap-2 px-4 md:hidden">
        {stickers.slice(0, 3).map((s) => (
          <Sticker key={s.src} src={s.src.replace("/images/", "/images/sm/")} color={s.blob} priority sizes="120px" className="w-[30%]" />
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ marquee */

function Marquee() {
  const words = ["Ajo", "Esusu", "Susu", "Adashe", "Chama", "Tontine", "Stokvel", "Paluwagan", "Tanda"];
  const row = [...words, ...words];
  return (
    <div className="relative overflow-hidden border-y border-ink/10 bg-ink py-5 text-cream">
      {/* no gap on the track: each item carries its own trailing space, so the two halves are exactly equal
          and the -50% loop point is seamless */}
      <div className="marquee flex w-max items-center whitespace-nowrap">
        {[...row, ...row].map((w, i) => (
          <span key={i} className="flex items-center gap-10 pr-10">
            <span className="display text-[clamp(28px,3.4vw,46px)]">{w}</span>
            <span className="ankara h-7 w-7 rounded-full" />
          </span>
        ))}
      </div>
      <div className="mx-auto mt-3 max-w-[1320px] px-5 text-center md:px-8">
        <span className="eyebrow text-cream/50">Same idea, many names, around the world</span>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ problem */

function Problem() {
  const img = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".problem-img",
        { scale: 1.18 },
        {
          scale: 1,
          ease: "none",
          scrollTrigger: { trigger: img.current, start: "top bottom", end: "bottom top", scrub: true },
        },
      );
      gsap.fromTo(
        img.current,
        { clipPath: "inset(12% 8% 12% 8% round 40px)" },
        {
          clipPath: "inset(0% 0% 0% 0% round 28px)",
          ease: "none",
          scrollTrigger: { trigger: img.current, start: "top 90%", end: "top 25%", scrub: true },
        },
      );
    });
    return () => ctx.revert();
  }, []);

  const pains: { icon: IconName; title: string; body: string; tone: string }[] = [
    {
      icon: "pot",
      title: "One person holds the pot",
      body: "Everybody's money sits with the collector. If they travel, fall sick or vanish, the circle is over.",
      tone: "bg-coral-soft text-coral",
    },
    {
      icon: "clock",
      title: "Somebody always pays late",
      body: "The collector chases people on WhatsApp every week, and the person whose turn it is waits.",
      tone: "bg-marigold-soft text-[#c07a12]",
    },
    {
      icon: "star",
      title: "Your good record goes nowhere",
      body: "Ten years of paying on time lives in one person's memory. No bank can see it.",
      tone: "bg-indigo-soft text-indigo",
    },
  ];

  return (
    <section className="relative mx-auto max-w-[1320px] px-5 py-28 md:px-8 md:py-40">
      <div className="grid gap-10 md:grid-cols-12">
        <div className="md:col-span-5">
          <FadeUp>
            <div className="eyebrow text-coral">The oldest fintech in Lagos</div>
          </FadeUp>
          <BlurWords
            as="h2"
            text={"Ajo already works.\nUntil the collector disappears."}
            className="display mt-5 text-[clamp(36px,4.6vw,68px)]"
          />
        </div>
        <FadeUp className="md:col-span-6 md:col-start-7 md:pt-12" delay={0.1}>
          <p className="text-[18px] leading-relaxed text-ink-2">
            Market women, tailors, office staff and students across West Africa save this way: a small group puts in the
            same amount every week, and each week one person takes the whole pot. It works on trust, and that is also
            how it breaks.
          </p>
        </FadeUp>
      </div>

      <div ref={img} className="relative mt-16 aspect-[16/9] overflow-hidden rounded-[28px] md:mt-24">
        <Image
          src="/images/circle-room.webp"
          alt="Six friends sitting in a circle in a Lagos living room, one handing an envelope to another"
          fill
          sizes="(max-width: 1320px) 100vw, 1320px"
          className="problem-img object-cover"
        />
        {/* phones: the quote covers most of the photo, so darken all of it for contrast */}
        <div className="absolute inset-0 bg-ink/45 md:hidden" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/20 to-transparent md:from-ink/60 md:via-transparent" />
        <div className="absolute bottom-6 left-6 right-6 flex flex-wrap items-end justify-between gap-4 md:bottom-10 md:left-10 md:right-10">
          <div className="max-w-[460px] font-display text-[clamp(22px,2.4vw,34px)] font-semibold leading-tight tracking-tight text-cream">
            &ldquo;Whose turn is it this week?&rdquo; shouldn&apos;t depend on who you trust.
          </div>
          <span className="eyebrow rounded-full bg-cream/15 px-3 py-1.5 text-cream backdrop-blur">Sunday · Surulere</span>
        </div>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {pains.map((p, i) => (
          <FadeUp key={p.title} delay={i * 0.08}>
            <div className="h-full rounded-[24px] border border-line bg-paper p-7">
              <span className={`flex h-11 w-11 items-center justify-center rounded-2xl ${p.tone}`}>
                <Icon name={p.icon} size={22} />
              </span>
              <h3 className="mt-6 font-display text-[22px] font-semibold tracking-tight">{p.title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-ink-2">{p.body}</p>
            </div>
          </FadeUp>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ pinned story */

const steps: { k: string; title: string; body: string; color: string }[] = [
  {
    k: "01",
    title: "Start a circle",
    body: "Pick the weekly amount, the number of people and how much collateral each one locks. That's the whole setup.",
    color: "#F4A73B",
  },
  {
    k: "02",
    title: "Friends join and lock collateral",
    body: "Each member locks a deposit and gives the contract permission to take exactly their contribution, nothing more. When the last seat fills, the payout order is drawn on-chain.",
    color: "#3A3FD8",
  },
  {
    k: "03",
    title: "Contributions collect themselves",
    body: "When a round is due, anyone can settle it. The contract pulls each payment, and if someone's wallet is empty, their collateral covers it and the miss goes on their record.",
    color: "#2C9C6A",
  },
  {
    k: "04",
    title: "Your turn, the pot lands",
    body: "The full pot goes straight to whoever's turn it is, in USDC, in about five seconds. At the end, everyone's collateral comes back.",
    color: "#F2684A",
  },
];

function Story() {
  const root = useRef<HTMLElement>(null);
  const [scene, setScene] = useState<Scene>(0);
  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: root.current,
        start: "top top",
        end: "bottom bottom",
        onUpdate: (self) => setScene(Math.min(3, Math.floor(self.progress * 4)) as Scene),
      });
      gsap.fromTo(
        ".story-phone",
        { y: 80, rotate: 4 },
        {
          y: -40,
          rotate: -2,
          ease: "none",
          scrollTrigger: { trigger: root.current, start: "top top", end: "bottom bottom", scrub: true },
        },
      );
      gsap.fromTo(
        ".story-bar",
        { scaleY: 0 },
        {
          scaleY: 1,
          ease: "none",
          scrollTrigger: { trigger: root.current, start: "top top", end: "bottom bottom", scrub: true },
        },
      );
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section id="how" ref={root} className="relative h-[420vh] bg-sand">
      <div className="sticky top-0 flex h-[100svh] items-center overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0 transition-colors duration-700"
          style={{ background: `radial-gradient(60% 60% at 70% 50%, ${steps[scene].color}2e, transparent 70%)` }}
        />
        <div className="relative mx-auto grid w-full max-w-[1320px] items-center gap-2 px-5 pt-16 md:grid-cols-12 md:gap-8 md:px-8 md:pt-0">
          <div className="md:col-span-5">
            <div className="eyebrow text-ink-2">How a circle runs</div>
            <div className="relative mt-4 pl-7 md:mt-8">
              <div className="absolute bottom-2 left-0 top-2 w-[2px] bg-ink/10">
                <div className="story-bar h-full w-full origin-top bg-ink" />
              </div>
              {steps.map((s, i) => (
                <div
                  key={s.k}
                  className={`py-1.5 transition-all duration-500 md:py-3 ${scene === i ? "" : "max-md:hidden"}`}
                  style={{ opacity: scene === i ? 1 : 0.32 }}
                >
                  <div className="flex items-baseline gap-3">
                    <span className="font-mono text-[12px] tabular" style={{ color: scene === i ? s.color : undefined }}>
                      {s.k}
                    </span>
                    <h3 className="font-display text-[clamp(22px,2.4vw,34px)] font-semibold leading-tight tracking-tight">
                      {s.title}
                    </h3>
                  </div>
                  <div
                    className="grid transition-all duration-700"
                    style={{
                      gridTemplateRows: scene === i ? "1fr" : "0fr",
                      transitionTimingFunction: "cubic-bezier(.16,1,.3,1)",
                    }}
                  >
                    <p className="overflow-hidden pl-[34px] text-[15px] leading-relaxed text-ink-2">
                      <span className="block pt-2">{s.body}</span>
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="relative flex justify-center md:col-span-7">
            <div className="story-phone relative aspect-[3/4] w-[min(80vw,52svh,520px)] md:w-[min(42vw,560px)]">
              {/* screen sits behind the photo; the keyed-out bezel and thumb frame it */}
              <div
                className="absolute overflow-hidden rounded-[9%/4.4%] bg-cream"
                style={{
                  left: "58.1%",
                  top: "41.6%",
                  width: "41.6%",
                  height: "69.4%",
                  transform: "translate(-50%,-50%) rotate(-6.4deg)",
                }}
              >
                <ScaledScreen scene={scene} />
              </div>
              <Image
                src="/images/hand-phone.webp"
                alt="A hand holding a phone showing the Ajo app"
                fill
                sizes="560px"
                className="pointer-events-none relative object-contain"
                style={{
                  maskImage: "linear-gradient(to bottom, #000 78%, transparent 97%)",
                  WebkitMaskImage: "linear-gradient(to bottom, #000 78%, transparent 97%)",
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Scales the 320×700 phone UI to fill its box. */
function ScaledScreen({ scene }: { scene: Scene }) {
  const box = useRef<HTMLDivElement>(null);
  const [k, setK] = useState(1);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setK(el.clientWidth / 320));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={box} className="h-full w-full">
      <div style={{ transform: `scale(${k})`, transformOrigin: "top left" }}>
        <PhoneScreen scene={scene} />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ safety */

function Safety() {
  const cards: { icon: IconName; title: string; body: string; bg: string; fg: string; label: string }[] = [
    {
      icon: "shield",
      title: "Collateral covers misses",
      body: "Every member locks a deposit to join. If an auto-debit fails, the round is paid from that deposit, so the person whose turn it is still gets paid.",
      bg: "bg-indigo-soft",
      fg: "text-indigo",
      label: "join()",
    },
    {
      icon: "shuffle",
      title: "The order is drawn on-chain",
      body: "Nobody picks who goes first. When the last seat fills, the contract shuffles the payout order with Soroban's on-chain randomness.",
      bg: "bg-marigold-soft",
      fg: "text-[#b87010]",
      label: "start()",
    },
    {
      icon: "bolt",
      title: "Anyone can close a round",
      body: "No collector needed. Once a round is due, any member, a bot or a keeper can call settle, and the money moves in one transaction.",
      bg: "bg-leaf-soft",
      fg: "text-leaf",
      label: "settle()",
    },
  ];
  return (
    <section id="safety" className="mx-auto max-w-[1320px] px-5 py-28 md:px-8 md:py-40">
      <div className="mx-auto max-w-[760px] text-center">
        <FadeUp>
          <div className="eyebrow text-leaf">Why it can&apos;t run away</div>
        </FadeUp>
        <BlurWords
          as="h2"
          text={"The rules live in code,\nnot in a collector's head."}
          className="display mt-5 text-[clamp(36px,4.6vw,68px)]"
        />
      </div>
      <div className="mt-16 grid gap-4 md:grid-cols-3">
        {cards.map((c, i) => (
          <FadeUp key={c.title} delay={i * 0.1}>
            <div className={`group relative h-full overflow-hidden rounded-[28px] ${c.bg} p-8 transition duration-500 hover:-translate-y-1`}>
              <div className="flex items-center justify-between">
                <span className={`flex h-14 w-14 items-center justify-center rounded-[18px] bg-paper shadow-sm ${c.fg}`}>
                  <Icon name={c.icon} size={28} />
                </span>
                <span className="font-mono text-[12px] text-ink-2">{c.label}</span>
              </div>
              <h3 className="mt-16 font-display text-[26px] font-semibold leading-tight tracking-tight">{c.title}</h3>
              <p className="mt-3 text-[15px] leading-relaxed text-ink-2">{c.body}</p>
            </div>
          </FadeUp>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ record (dark) */

function Record() {
  const root = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>(".rec-num").forEach((el, i) => {
        const target = Number(el.dataset.value);
        const o = { v: 0 };
        gsap.to(o, {
          v: target,
          duration: 2,
          delay: i * 0.15,
          ease: "power2.out",
          onUpdate: () => (el.textContent = Math.round(o.v).toLocaleString("en-US")),
          scrollTrigger: { trigger: ".rec-card", start: "top 75%" },
        });
      });
      gsap.from(".rec-dot", {
        scale: 0,
        duration: 0.5,
        ease: "back.out(2)",
        stagger: 0.035,
        scrollTrigger: { trigger: ".rec-card", start: "top 75%" },
      });
    }, root);
    return () => ctx.revert();
  }, []);
  const dots = Array.from({ length: 24 }, (_, i) => (i === 9 ? "miss" : "ok"));
  return (
    <section id="record" ref={root} className="relative overflow-hidden bg-night py-28 text-cream md:py-40">
      <div className="pointer-events-none absolute -right-40 top-20 h-[600px] w-[600px] rounded-full border border-cream/10" />
      <div className="pointer-events-none absolute -right-10 top-60 h-[600px] w-[600px] rounded-full border border-cream/5" />
      <div className="relative mx-auto grid max-w-[1320px] items-center gap-16 px-5 md:grid-cols-12 md:px-8">
        <div className="md:col-span-6">
          <div className="eyebrow text-marigold">Your record goes with you</div>
          <BlurWords
            as="h2"
            text={"Every payment on time\nbecomes proof."}
            className="display mt-5 text-[clamp(36px,4.6vw,68px)]"
          />
          <p className="mt-7 max-w-[520px] text-[18px] leading-relaxed text-cream/65">
            Each member builds a public savings record: circles finished, payments missed and total saved. It belongs to
            your wallet, not to an app, so the next circle, or a lender, can see that you pay.
          </p>
          <div className="mt-8 flex flex-wrap gap-2">
            {["reputation(who)", "completed", "missed", "contributed"].map((t) => (
              <span key={t} className="rounded-full border border-cream/15 px-3 py-1.5 font-mono text-[12px] text-cream/70">
                {t}
              </span>
            ))}
          </div>
        </div>
        <div className="md:col-span-5 md:col-start-8">
          <div className="rec-card rounded-[28px] border border-cream/10 bg-cream/[0.04] p-7 backdrop-blur">
            <div className="flex items-center gap-3">
              <span className="relative h-12 w-12 overflow-hidden rounded-full bg-marigold">
                <Image src="/images/sm/cut-trader.webp" alt="" fill sizes="48px" className="object-cover object-top" />
              </span>
              <div>
                <div className="font-medium">Ngozi A.</div>
                <div className="font-mono text-[11px] text-cream/50">GCPL…5EKL</div>
              </div>
              <span className="ml-auto flex items-center gap-1 rounded-full bg-leaf/20 px-2.5 py-1 text-[12px] text-[#7ee0ae]">
                <Icon name="star" size={13} /> Trusted saver
              </span>
            </div>
            <div className="mt-8 grid grid-cols-3 gap-3">
              {[
                ["6", "circles done"],
                ["1", "missed"],
                ["4,200", "USDC saved"],
              ].map(([n, l]) => (
                <div key={l} className="rounded-2xl bg-cream/[0.05] p-4">
                  <div className="rec-num font-display text-[34px] font-semibold tabular tracking-tight" data-value={n.replace(",", "")}>
                    {n}
                  </div>
                  <div className="eyebrow mt-1 text-[10px] text-cream/50">{l}</div>
                </div>
              ))}
            </div>
            <div className="eyebrow mt-8 text-[10px] text-cream/50">Last 24 rounds</div>
            <div className="mt-3 grid grid-cols-12 gap-1.5">
              {dots.map((d, i) => (
                <span
                  key={i}
                  className={`rec-dot aspect-square rounded-full ${d === "ok" ? "bg-leaf" : "bg-coral"}`}
                />
              ))}
            </div>
            <div className="mt-4 text-[12px] text-cream/40">Example record. Yours is read live from the contract.</div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ market */

function Market() {
  const root = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".market-img",
        { yPercent: -12 },
        {
          yPercent: 12,
          ease: "none",
          scrollTrigger: { trigger: root.current, start: "top bottom", end: "bottom top", scrub: true },
        },
      );
    }, root);
    return () => ctx.revert();
  }, []);
  const facts: { icon: IconName; t: string; b: string }[] = [
    { icon: "drop", t: "Saved in USDC", b: "Your pot holds its value while it waits for your turn." },
    { icon: "clock", t: "About 5 seconds", b: "A round settles in one Stellar transaction." },
    { icon: "wallet", t: "Fractions of a cent", b: "Network fees are tiny, so small weekly amounts still make sense." },
  ];
  return (
    <section ref={root} className="relative min-h-[110svh] overflow-hidden">
      <div className="market-img absolute inset-[-12%_0]">
        <Image src="/images/market.webp" alt="A busy Lagos market street at golden hour" fill sizes="100vw" className="object-cover" />
      </div>
      <div className="absolute inset-0 bg-gradient-to-b from-night/70 via-night/30 to-night/80" />
      <div className="relative mx-auto flex min-h-[110svh] max-w-[1320px] flex-col justify-between px-5 py-24 text-cream md:px-8">
        <div className="max-w-[820px]">
          <div className="eyebrow text-cream/70">Built on Stellar</div>
          <BlurWords
            as="h2"
            text={"Made for the market,\nnot the bank."}
            className="display mt-5 text-[clamp(40px,6vw,92px)]"
          />
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          {facts.map((f, i) => (
            <FadeUp key={f.t} delay={i * 0.08}>
              <div className="rounded-[24px] border border-cream/15 bg-night/40 p-6 backdrop-blur-md">
                <Icon name={f.icon} size={24} className="text-marigold" />
                <div className="mt-5 font-display text-[22px] font-semibold tracking-tight">{f.t}</div>
                <div className="mt-1 text-[14px] leading-relaxed text-cream/70">{f.b}</div>
              </div>
            </FadeUp>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ CTA + footer */

function Cta() {
  return (
    <section className="relative overflow-hidden px-5 py-28 md:px-8 md:py-40">
      <div className="mx-auto flex max-w-[1100px] flex-col items-center text-center">
        <Sticker
          src="/images/cut-friends.webp"
          color="#F4A73B"
          alt="Two friends high-fiving"
          aspect={1.449}
          blobTop={30}
          cut={80}
          shape="wobble"
          sizes="520px"
          className="mb-10 w-[min(88vw,520px)]"
        />
        <BlurWords as="h2" text={"Start your circle\nthis Sunday."} className="display text-[clamp(44px,7vw,108px)]" />
        <p className="mt-6 max-w-[520px] text-[18px] leading-relaxed text-ink-2">
          It runs on Stellar testnet today. Grab free demo USDC, invite two friends, and watch a full circle pay out.
        </p>
        <Link
          href="/app"
          className="group mt-9 flex items-center gap-3 rounded-full bg-ink py-3.5 pl-7 pr-3.5 text-[16px] font-medium text-cream transition hover:bg-indigo"
        >
          Open the app
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-marigold text-ink transition group-hover:translate-x-0.5">
            <Icon name="arrow-right" size={17} />
          </span>
        </Link>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="border-t border-line">
      <div className="ankara h-3 w-full opacity-90" />
      <div className="mx-auto grid max-w-[1320px] gap-10 px-5 py-14 md:grid-cols-12 md:px-8">
        <div className="md:col-span-5">
          <div className="flex items-center gap-2">
            <Logo size={28} />
            <span className="font-display text-[22px] font-semibold tracking-tight">ajo</span>
          </div>
          <p className="mt-4 max-w-[360px] text-[14px] leading-relaxed text-ink-2">
            Rotating savings circles on Stellar. Built for Stellar Hacks: Full Orbit. Testnet only: the USDC here is a
            demo token, not real money.
          </p>
        </div>
        <div className="min-w-0 space-y-3 md:col-span-7">
          {[
            ["Ajo contract", AJO_ID],
            ["Demo USDC", USDC_ID],
          ].map(([l, id]) => (
            <a
              key={id}
              href={`${EXPLORER}/contract/${id}`}
              target="_blank"
              rel="noreferrer"
              className="group flex items-center justify-between gap-4 rounded-2xl border border-line bg-paper px-5 py-4 transition hover:border-ink"
            >
              <span className="eyebrow text-mute">{l}</span>
              <span className="min-w-0 truncate font-mono text-[12px] text-ink-2 md:text-[13px]">{id}</span>
              <Icon name="arrow-up-right" size={16} className="shrink-0 text-ink-2 transition group-hover:text-ink" />
            </a>
          ))}
        </div>
      </div>
    </footer>
  );
}

export default function Landing() {
  return (
    <main className="overflow-x-clip">
      <SmoothScroll />
      <Nav />
      <Hero />
      <Marquee />
      <Problem />
      <Story />
      <Safety />
      <Record />
      <Market />
      <Cta />
      <Footer />
    </main>
  );
}
