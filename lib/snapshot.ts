import { readFile } from "node:fs/promises";
import path from "node:path";
import type { Network } from "./real";
import type { Peers, Wrapped } from "./stats";

export type Snapshot = {
  network: Network;
  generatedAt: number;
  traders: number;
  volume: number[]; // ascending, one per account that traded in the year
  winRate: number[]; // ascending, accounts with 10+ closes
  activeDays: number[]; // ascending
};

export const MIN_CLOSES = 10;

export async function loadSnapshot(network: Network): Promise<Snapshot | null> {
  try {
    return JSON.parse(await readFile(path.join(process.cwd(), "data", `snapshot-${network}.json`), "utf8"));
  } catch {
    return null;
  }
}

const below = (sorted: number[], v: number) => {
  let lo = 0, hi = sorted.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (sorted[mid] < v) lo = mid + 1;
    else hi = mid;
  }
  return lo;
};

const pct = (sorted: number[], v: number) => Math.floor((below(sorted, v) / sorted.length) * 1000) / 10;

export function peersFor(snap: Snapshot | null, w: Wrapped): Peers | null {
  if (!snap || snap.traders < 5 || w.volume <= 0) return null;
  const above = snap.volume.length - below(snap.volume, w.volume + Number.EPSILON);
  return {
    traders: snap.traders,
    volumePct: pct(snap.volume, w.volume),
    volumeRank: above + 1,
    winRatePct: w.winRate !== null && w.closes >= MIN_CLOSES && snap.winRate.length >= 5 ? pct(snap.winRate, w.winRate) : null,
    activeDaysPct: pct(snap.activeDays, w.activeDays),
  };
}
