"use client";

import {
  animate, motion, useMotionValue, useTransform,
} from "framer-motion";
import { useEffect, useState } from "react";
import {
  MONTHS, WEEKDAYS, activePeerLine, BLURB, duration, ordinal, signed, usd, volumePeerLine, winRatePeerLine,
} from "@/lib/format";
import { LOGO_PATH, LOGO_VIEWBOX } from "@/lib/logo";
import type { Wrapped } from "@/lib/stats";

export { usd };
export type CardProps = { d: Wrapped; shareUrl?: string | null };

type Count = { to: number; fmt: (n: number) => string };
type Line = string | { t: string; accent: true };

function CountUp({ to, fmt }: Count) {
  const [v, setV] = useState(0);
  useEffect(() => {
    const c = animate(0, to, { duration: 1.4, delay: 0.35, ease: [0.16, 1, 0.3, 1], onUpdate: setV });
    return () => c.stop();
  }, [to]);
  return <>{fmt(v)}</>;
}

function Frame({ visual, big, label, lines, loss = false }: { visual: React.ReactNode; big: string | Count; label: string; lines: (Line | null)[]; loss?: boolean }) {
  const finalText = typeof big === "string" ? big : big.fmt(big.to);
  const size = finalText.length > 8 ? "text-4xl" : finalText.length > 6 ? "text-5xl" : "text-6xl";
  const shown = lines.filter((l): l is Line => l !== null);
  return (
    <div className="relative flex h-full flex-col items-center px-6 pb-10 pt-12 text-center">
      <div
        className="pointer-events-none absolute inset-0"
        style={{ background: "radial-gradient(70% 38% at 50% 34%, rgba(124,245,200,.12), transparent 70%)" }}
      />
      <div className="relative grid w-full flex-1 place-items-center">{visual}</div>
      <div className="relative">
        <motion.div
          initial={{ y: 14, opacity: 0, filter: "blur(8px)" }} animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
          transition={{ delay: 0.3, duration: 0.6 }}
          className={`font-[family-name:var(--font-display)] glow leading-none ${size}`}
        >
          {typeof big === "string" ? big : <CountUp {...big} />}
        </motion.div>
        <motion.div initial={{ opacity: 0, letterSpacing: "0.3em" }} animate={{ opacity: 1, letterSpacing: "0.02em" }}
          transition={{ delay: 0.5, duration: 0.8 }} className={`mt-2 text-lg ${loss ? "text-[var(--loss)]" : "text-[var(--accent)]"}`}>
          {label}
        </motion.div>
        <div className="mt-8 space-y-1 text-sm">
          {shown.map((l, i) => {
            const accent = typeof l !== "string";
            return (
              <motion.p key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.9 + 0.15 * i, duration: 0.5 }}
                className={accent ? "text-[var(--accent)]" : i ? "text-[var(--dim)]" : ""}>
                {accent ? `▲ ${l.t}` : l}
              </motion.p>
            );
          })}
        </div>
      </div>
    </div>
  );
}

const peer = (t: string | null): Line | null => (t ? { t, accent: true } : null);

/** One dot per active day on a slowly turning spiral, over faint rings. */
function Spiral({ count }: { count: number }) {
  const dots = Math.min(Math.max(count, 1), 365);
  return (
    <svg viewBox="-100 -100 200 200" className="w-full max-w-[300px]" role="img" aria-label={`${count} active days`}>
      {[34, 50, 66, 80, 94].map((r, k) => (
        <motion.circle key={r} r={r} fill="none" stroke="var(--accent-soft)" strokeWidth={0.4} strokeDasharray="1 3"
          initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 0.6, scale: 1 }} transition={{ delay: 0.1 * k, duration: 0.8 }} />
      ))}
      <g style={{ animation: "spin 140s linear infinite" }}>
        {Array.from({ length: dots }, (_, k) => {
          const a = k * 0.62;
          const r = 26 + Math.sqrt(k / dots) * 64;
          return (
            <motion.circle key={k} cx={Math.cos(a) * r} cy={Math.sin(a) * r} r={2.6}
              fill="var(--accent)" style={{ filter: "drop-shadow(0 0 3px var(--accent))" }}
              initial={{ opacity: 0, scale: 0 }} animate={{ opacity: 0.4 + (k / dots) * 0.6, scale: 1 }}
              transition={{ delay: 0.04 * k, duration: 0.3 }} />
          );
        })}
      </g>
      <motion.g initial={{ opacity: 0 }} animate={{ opacity: [0.85, 1, 0.85] }} transition={{ duration: 3, repeat: Infinity }}
        style={{ filter: "drop-shadow(0 0 6px rgba(255,255,255,.5))" }}>
        <svg x="-17" y="-17" width="34" height="34" viewBox={LOGO_VIEWBOX} fill="var(--fg)">
          <path d={LOGO_PATH} fillRule="evenodd" />
        </svg>
      </motion.g>
    </svg>
  );
}

export function Intro({ d }: CardProps) {
  const since = new Date(d.joinedAtMs).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
  return (
    <Frame
      visual={<Spiral count={d.activeDays} />}
      big={String(d.year)}
      label={`${ordinal(d.joinRank)} to join REAL${d.network === "testnet" ? " testnet" : ""}`}
      lines={[
        `With us since ${since}`,
        `Active on ${d.activeDays} ${d.activeDays === 1 ? "day" : "days"}`,
        `Member #${d.joinRank} of ${d.totalAccounts}`,
        peer(activePeerLine(d)),
        d.truncated ? "Very active account: figures are partial" : null,
      ]}
    />
  );
}

/** Twelve lines, one per month; amplitude follows sqrt of volume so quiet months stay visible. The peak breathes. */
function Waves({ monthly }: { monthly: number[] }) {
  const max = Math.max(...monthly, 1);
  const peakMonth = monthly.indexOf(max);
  return (
    <svg viewBox="0 0 300 230" className="w-full" role="img" aria-label="Volume by month">
      {monthly.map((v, m) => {
        const amp = v > 0 ? 4 + Math.sqrt(v / max) * 26 : 0;
        const y = 36 + m * 15;
        const path = Array.from({ length: 41 }, (_, x) => {
          const px = x * 7.5;
          const env = Math.sin((x / 40) * Math.PI);
          const py = y - env * amp * (0.65 + 0.35 * Math.sin(x * 0.7 + m * 1.3));
          return `${x ? "L" : "M"}${px},${py.toFixed(1)}`;
        }).join(" ");
        const peak = v === max && v > 0;
        return (
          <motion.path key={m} d={path} fill="none" pathLength={1} strokeDasharray={1}
            stroke={peak ? "var(--accent)" : "var(--accent-soft)"} strokeWidth={peak ? 1.8 : 1}
            style={peak ? { filter: "drop-shadow(0 0 4px var(--accent))" } : undefined}
            initial={{ strokeDashoffset: 1 }}
            animate={{ strokeDashoffset: 0, ...(peak ? { strokeWidth: [1.8, 2.6, 1.8] } : {}) }}
            transition={{ strokeDashoffset: { delay: 0.06 * m, duration: 0.9 }, strokeWidth: { delay: 1.6, duration: 2.4, repeat: Infinity } }} />
        );
      })}
      {max > 0 && (
        <motion.text x="296" y="14" textAnchor="end" fontSize="8" fill="var(--accent)"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.2 }}>
          PEAK · {MONTHS[peakMonth].slice(0, 3).toUpperCase()}
        </motion.text>
      )}
    </svg>
  );
}

export function VolumeCard({ d }: CardProps) {
  return (
    <Frame
      visual={<Waves monthly={d.monthlyVolume} />}
      big={{ to: d.volume, fmt: usd }}
      label="Traded"
      lines={
        d.volume > 0
          ? [`Your biggest month was ${MONTHS[d.biggestMonth]}: ${usd(d.monthlyVolume[d.biggestMonth])}`, peer(volumePeerLine(d)), `${d.tradeCount} fills across ${d.marketsTraded} ${d.marketsTraded === 1 ? "market" : "markets"}`]
          : ["No trades yet in 2026", "Your year is still ahead"]
      }
    />
  );
}

function Bars({ items, signedMode = false }: { items: { label: string; value: number; text: string }[]; signedMode?: boolean }) {
  const max = Math.max(...items.map((i) => Math.abs(i.value)), 1e-9);
  return (
    <div className="flex h-60 w-full items-end justify-center gap-5">
      {items.map((it, k) => {
        const h = Math.max(4, (Math.abs(it.value) / max) * 100);
        const neg = signedMode && it.value < 0;
        return (
          <div key={it.label} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
            <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 * k + 0.7 }} className="text-[11px]">
              {it.text}
            </motion.span>
            <motion.div
              className="w-full max-w-20 rounded-sm"
              style={{
                background: neg ? "repeating-linear-gradient(135deg, var(--dim) 0 1px, transparent 1px 5px)" : "var(--fg)",
                boxShadow: neg ? "none" : "0 0 24px rgba(255,255,255,.35)",
                border: neg ? "1px solid var(--dim)" : "none",
              }}
              initial={{ height: 0 }} animate={{ height: `${h}%` }}
              transition={{ delay: 0.15 * k, duration: 0.9, ease: [0.16, 1, 0.3, 1] }} />
            <span className="max-w-full truncate text-xs text-[var(--dim)]">{it.label}</span>
          </div>
        );
      })}
    </div>
  );
}

export function FeesCard({ d }: CardProps) {
  const rebate = d.fees < 0;
  return (
    <Frame
      visual={
        <Bars signedMode items={[
          { label: rebate ? "Rebates" : "Fees", value: -d.fees, text: usd(Math.abs(d.fees)) },
          { label: "Funding", value: d.funding, text: signed(d.funding) },
        ]} />
      }
      big={{ to: Math.abs(d.fees), fmt: usd }}
      label={rebate ? "Earned in rebates" : "Paid in fees"}
      lines={[d.funding >= 0 ? `Funding received: ${usd(d.funding)}` : `Funding paid: ${usd(-d.funding)}`, `${Math.round(d.takerShare * 100)}% of your volume was taker`]}
    />
  );
}

export function MarketCard({ d }: CardProps) {
  if (!d.topMarket) return <Frame visual={null} big="—" label="No market yet" lines={["Place a trade to see your favourite market"]} />;
  return (
    <Frame
      visual={<Bars items={d.topMarkets.map((m) => ({ label: m.symbol, value: m.volume, text: usd(m.volume) }))} />}
      big={d.topMarket.symbol}
      label={`${Math.round(d.topMarket.share * 100)}% of your volume`}
      lines={[`${usd(d.topMarket.volume)} traded on ${d.topMarket.symbol}`, `${Math.round(d.longShare * 100)}% long, ${Math.round((1 - d.longShare) * 100)}% short`]}
    />
  );
}

/** One cell per close; wins sweep in left to right, then shimmer. */
function Grid({ wins, total }: { wins: number; total: number }) {
  const cells = Math.min(Math.max(total, 1), 280);
  const cols = Math.max(8, Math.min(28, Math.ceil(Math.sqrt(cells * 2.2))));
  const lit = Math.round((wins / Math.max(total, 1)) * cells);
  return (
    <div className="grid w-full gap-1" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }} role="img" aria-label={`${wins} of ${total} closes won`}>
      {Array.from({ length: cells }, (_, k) => (
        <motion.div key={k} className="aspect-square rounded-[3px]"
          initial={{ opacity: 0, scale: 0.4 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.008 * k, duration: 0.25 }}>
          <div className={`h-full w-full rounded-[3px] ${k < lit ? "shimmer" : ""}`}
            style={{
              background: k < lit ? "var(--fg)" : "var(--line)", boxShadow: k < lit ? "0 0 8px rgba(255,255,255,.4)" : "none",
              animationDelay: `${(k % cols) * 0.12}s`,
            }} />
        </motion.div>
      ))}
    </div>
  );
}

export function WinRateCard({ d }: CardProps) {
  if (d.winRate === null)
    return <Frame visual={null} big="—" label="No closed positions" lines={["Close a position to see your win rate"]} />;
  return (
    <Frame
      visual={<Grid wins={d.wins} total={d.closes} />}
      big={{ to: d.winRate * 100, fmt: (n) => `${Math.round(n)}%` }}
      label="Of your closes won"
      lines={[`${d.wins} of ${d.closes} closes ended in profit`, peer(winRatePeerLine(d))]}
    />
  );
}

export function BestWorstCard({ d }: CardProps) {
  if (d.bestClose === null || d.worstClose === null)
    return <Frame visual={null} big="—" label="No closes yet" lines={["Your best and worst trades show up here"]} />;
  return (
    <Frame
      visual={<Bars signedMode items={[{ label: "Best", value: d.bestClose, text: signed(d.bestClose) }, { label: "Worst", value: d.worstClose, text: signed(d.worstClose) }]} />}
      big={{ to: d.bestClose, fmt: signed }}
      label="Best close"
      lines={[`Worst close: ${signed(d.worstClose)}`, `Across ${d.closes} closed positions`]}
    />
  );
}

function Gauge({ value, max = 50 }: { value: number; max?: number }) {
  const t = Math.min(value / max, 1);
  const ang = useMotionValue(Math.PI);
  const x2 = useTransform(ang, (a) => 100 + Math.cos(a) * 62);
  const y2 = useTransform(ang, (a) => 100 - Math.sin(a) * 62);
  useEffect(() => {
    const c = animate(ang, Math.PI * (1 - t), { duration: 1.4, delay: 0.2, ease: [0.34, 1.4, 0.5, 1] });
    return () => c.stop();
  }, [ang, t]);
  return (
    <svg viewBox="0 0 200 120" className="w-full max-w-[320px]" role="img" aria-label={`${value.toFixed(1)}x average leverage`}>
      {Array.from({ length: 11 }, (_, k) => {
        const a = Math.PI * (1 - k / 10);
        return <line key={k} x1={100 + Math.cos(a) * 88} y1={100 - Math.sin(a) * 88} x2={100 + Math.cos(a) * 94} y2={100 - Math.sin(a) * 94} stroke="var(--dim)" strokeWidth="0.8" />;
      })}
      <path d="M 20 100 A 80 80 0 0 1 180 100" fill="none" stroke="var(--line)" strokeWidth="10" strokeLinecap="round" />
      <motion.path d="M 20 100 A 80 80 0 0 1 180 100" fill="none" stroke="var(--accent)" strokeWidth="10" strokeLinecap="round"
        pathLength={1} strokeDasharray={1} initial={{ strokeDashoffset: 1 }} animate={{ strokeDashoffset: 1 - t }}
        transition={{ duration: 1.4, delay: 0.2, ease: [0.34, 1.4, 0.5, 1] }} style={{ filter: "drop-shadow(0 0 5px var(--accent))" }} />
      <motion.line x1="100" y1="100" x2={x2} y2={y2} stroke="var(--fg)" strokeWidth="2" strokeLinecap="round" />
      <circle cx="100" cy="100" r="4" fill="var(--fg)" />
    </svg>
  );
}

export function LeverageCard({ d }: CardProps) {
  if (d.avgLeverage === null)
    return <Frame visual={null} big="—" label="No leverage data" lines={["Close a position to see how you size up"]} />;
  return (
    <Frame
      visual={<Gauge value={d.avgLeverage} />}
      big={{ to: d.avgLeverage, fmt: (n) => `${n.toFixed(1)}x` }}
      label="Average leverage"
      lines={[d.crossShare !== null ? `${Math.round(d.crossShare * 100)}% of positions on cross margin` : null]}
    />
  );
}

function Heat({ heat }: { heat: number[] }) {
  const max = Math.max(...heat, 1);
  return (
    <div className="grid w-full gap-[2px]" style={{ gridTemplateColumns: "repeat(24, 1fr)" }} role="img" aria-label="Activity by weekday and hour">
      {heat.map((v, k) => (
        <motion.div key={k} className="aspect-square rounded-[2px]"
          style={{ background: v ? "var(--accent)" : "var(--line)", opacity: v ? 0.25 + 0.75 * (v / max) : 1 }}
          initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.006 * ((k % 24) + Math.floor(k / 24) * 2), duration: 0.3 }} />
      ))}
    </div>
  );
}

/** Rotates the UTC week/hour matrix into the viewer's timezone (whole-hour offsets). */
function localHeat(heat: number[]) {
  const shift = Math.round(-new Date().getTimezoneOffset() / 60);
  const out = Array<number>(168).fill(0);
  heat.forEach((v, k) => {
    out[(((k + shift) % 168) + 168) % 168] += v;
  });
  return out;
}

export function RhythmCard({ d }: CardProps) {
  if (!d.tradeCount) return <Frame visual={null} big="—" label="No rhythm yet" lines={["Trade to see when you are most active"]} />;
  const h = localHeat(d.heat);
  const peak = h.indexOf(Math.max(...h));
  const hour = peak % 24;
  const day = Math.floor(peak / 24);
  const night = hour >= 22 || hour < 5;
  return (
    <Frame
      visual={<Heat heat={h} />}
      big={`${String(hour).padStart(2, "0")}:00`}
      label="Your busiest hour"
      lines={[night ? "Night owl" : "Daylight trader", `${WEEKDAYS[day]}s are your day`, "Local time"]}
    />
  );
}

export function StreakCard({ d }: CardProps) {
  const run = Math.min(d.longestStreak, 40);
  return (
    <Frame
      visual={
        <div className="flex h-40 w-full items-end justify-center gap-[3px]">
          {Array.from({ length: run }, (_, k) => (
            <motion.div key={k} className="max-w-6 flex-1 rounded-[2px] bg-[var(--fg)]" style={{ boxShadow: "0 0 10px rgba(255,255,255,.35)" }}
              initial={{ height: 0 }} animate={{ height: `${25 + (k / Math.max(run - 1, 1)) * 75}%` }}
              transition={{ delay: 0.04 * k, duration: 0.5, ease: [0.16, 1, 0.3, 1] }} />
          ))}
        </div>
      }
      big={{ to: d.longestStreak, fmt: (n) => String(Math.round(n)) }}
      label={d.longestStreak === 1 ? "Day streak" : "Days in a row"}
      lines={[
        d.longestHoldMs !== null ? `Longest position held: ${duration(d.longestHoldMs)}` : "No closed positions yet",
        d.avgHoldMs !== null ? `Average hold: ${duration(d.avgHoldMs)}` : null,
      ]}
    />
  );
}

export function LifetimePnlCard({ d }: CardProps) {
  const total = d.lifetimePnl;
  return (
    <Frame
      loss={total < 0}
      visual={
        <Bars signedMode items={[
          { label: "Realised", value: d.realisedPnl, text: signed(d.realisedPnl) },
          { label: "Open", value: d.unrealisedPnl, text: signed(d.unrealisedPnl) },
          { label: "Total", value: total, text: signed(total) },
        ]} />
      }
      big={{ to: total, fmt: signed }}
      label="Lifetime PnL"
      lines={["All time since you joined, after fees and funding", `Realised ${signed(d.realisedPnl)} · Open ${signed(d.unrealisedPnl)}`]}
    />
  );
}

/** The finished share image, tilting with the pointer and catching a one-off light sweep. */
export function TraderCard({ d, shareUrl }: CardProps) {
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  return (
    <div className="relative grid h-full place-items-center px-5 pb-4 pt-10" style={{ perspective: 900 }}>
      <div className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(60% 40% at 50% 50%, rgba(124,245,200,.14), transparent 70%)" }} />
      {shareUrl ? (
        <motion.div
          className="relative w-full overflow-hidden rounded-2xl shadow-[0_30px_80px_rgba(0,0,0,.7)]"
          style={{ rotateX: rx, rotateY: ry, transformStyle: "preserve-3d" }}
          initial={{ opacity: 0, scale: 0.92, rotateY: -20 }} animate={{ opacity: 1, scale: 1, rotateY: 0 }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
          onPointerMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            ry.set(((e.clientX - r.left) / r.width - 0.5) * 14);
            rx.set(-((e.clientY - r.top) / r.height - 0.5) * 14);
          }}
          onPointerLeave={() => { rx.set(0); ry.set(0); }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={shareUrl} alt={`Your REAL Wrapped ${d.year}: ${d.traderType}, ${usd(d.volume)} traded`} className="block w-full" />
          <motion.div
            className="pointer-events-none absolute inset-y-0 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/30 to-transparent"
            initial={{ left: "-40%" }} animate={{ left: "140%" }} transition={{ delay: 0.9, duration: 1.1, ease: "easeInOut" }} />
        </motion.div>
      ) : (
        <p className="text-xs text-[var(--dim)]">Forging your card…</p>
      )}
      <span className="sr-only">{BLURB[d.traderType]}</span>
    </div>
  );
}
