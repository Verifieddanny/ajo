"use client";

import { beadColor } from "./bits";
import { Status, type Circle } from "@/lib/stellar";

/**
 * The circle drawn as a ring of beads. Seats fill as people join; once the
 * circle runs, beads are in payout order, the current round's bead is large
 * and pulsing, and beads that have already been paid out get a check.
 */
export function CircleRing({ circle, me, size = 320 }: { circle: Circle; me?: string; size?: number }) {
  const n = circle.size;
  const R = 120;
  const members = circle.members;
  const status = circle.status as unknown as Status;
  const active = status === Status.Active;
  const done = status === Status.Done;
  const progress = done ? 1 : active ? circle.round / n : members.length / n;

  const seats = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    return { i, x: 160 + Math.cos(a) * R, y: 160 + Math.sin(a) * R, addr: members[i] as string | undefined };
  });

  const circ = 2 * Math.PI * R;
  return (
    <svg viewBox="0 0 320 320" width={size} height={size} className="max-w-full" role="img" aria-label="Circle members">
      <circle cx="160" cy="160" r={R} fill="none" stroke="#e7ddcd" strokeWidth="10" />
      <circle
        cx="160"
        cy="160"
        r={R}
        fill="none"
        stroke={done ? "#2C9C6A" : "#1B1714"}
        strokeWidth="10"
        strokeLinecap="round"
        strokeDasharray={`${circ * progress} ${circ}`}
        transform="rotate(-90 160 160)"
        style={{ transition: "stroke-dasharray 1s cubic-bezier(.16,1,.3,1)" }}
      />
      {seats.map((s) => {
        const current = active && s.i === circle.round;
        const paidOut = (active && s.i < circle.round) || done;
        if (!s.addr) {
          return (
            <g key={s.i}>
              <circle cx={s.x} cy={s.y} r="15" fill="#fffdf9" stroke="#cbbfac" strokeWidth="2" strokeDasharray="4 4" />
              <path
                d={`M${s.x - 5} ${s.y}h10M${s.x} ${s.y - 5}v10`}
                stroke="#8a8076"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </g>
          );
        }
        const r = current ? 24 : 17;
        return (
          <g key={s.i}>
            {current && (
              <circle cx={s.x} cy={s.y} r={r} fill={beadColor(s.addr)} opacity=".35">
                <animate attributeName="r" values={`${r};${r + 14}`} dur="2s" repeatCount="indefinite" />
                <animate attributeName="opacity" values=".35;0" dur="2s" repeatCount="indefinite" />
              </circle>
            )}
            <circle cx={s.x} cy={s.y} r={r} fill={beadColor(s.addr)} stroke="#fffdf9" strokeWidth="3" />
            {s.addr === me && <circle cx={s.x} cy={s.y} r={r + 5} fill="none" stroke="#1B1714" strokeWidth="2" />}
            {paidOut && (
              <path
                d={`M${s.x - 6} ${s.y}l4 4 8-8`}
                fill="none"
                stroke="#fff"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
            {active && (
              <text
                x={s.x}
                y={s.y + (s.y > 160 ? r + 18 : -r - 8)}
                textAnchor="middle"
                className="fill-mute font-mono"
                fontSize="10"
              >
                {String(s.i + 1).padStart(2, "0")}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
