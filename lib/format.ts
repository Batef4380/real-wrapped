import type { TraderType, Wrapped } from "./stats";

export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export const usd = (v: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency", currency: "USD", notation: Math.abs(v) >= 10_000 ? "compact" : "standard",
    maximumFractionDigits: Math.abs(v) >= 10_000 ? 0 : 2,
  }).format(v);

export const signed = (v: number) => `${v >= 0 ? "+" : "-"}${usd(Math.abs(v))}`;

export function duration(ms: number) {
  const m = ms / 60_000;
  if (m < 60) return `${Math.max(1, Math.round(m))} min`;
  if (m < 60 * 48) return `${(m / 60).toFixed(1)} hours`;
  return `${(m / 1440).toFixed(1)} days`;
}

export function ordinal(n: number) {
  const r = n % 100;
  if (r >= 11 && r <= 13) return `${n}th`;
  return `${n}${["th", "st", "nd", "rd"][n % 10 > 3 ? 0 : n % 10]}`;
}

export const shortAddr = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`;

export const BLURB: Record<TraderType, string> = {
  Newcomer: "Your year is just starting.",
  Degen: "High leverage, higher conviction.",
  Scalper: "In and out before you blinked.",
  "Diamond Hands": "Patience is a position.",
  "Funding Farmer": "Funding paid you more than fees cost.",
  Explorer: "Many markets, no favourites.",
  "Steady Hand": "Balanced sizing, steady pace.",
};

/** Peer comparison lines, only phrased positively when they are true. */
export function volumePeerLine(d: Wrapped) {
  const p = d.peers;
  if (!p) return null;
  return p.volumePct >= 50 ? `More volume than ${p.volumePct}% of traders` : `#${p.volumeRank} by volume of ${p.traders} traders`;
}
export const winRatePeerLine = (d: Wrapped) =>
  d.peers?.winRatePct != null && d.peers.winRatePct >= 50 ? `Higher win rate than ${d.peers.winRatePct}% of traders` : null;
export const activePeerLine = (d: Wrapped) =>
  d.peers && d.peers.activeDaysPct >= 50 ? `More active days than ${d.peers.activeDaysPct}% of traders` : null;
