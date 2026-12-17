import {
  Account, Fill, Funding, Market, Position, YEAR_FROM_MS, YEAR_TO_MS,
} from "./real";

export type Wrapped = {
  network: "mainnet" | "testnet";
  year: number;
  accountId: string;
  joinedAtMs: number;
  joinRank: number;
  totalAccounts: number;
  activeDays: number;
  tradeCount: number;
  volume: number;
  monthlyVolume: number[]; // 12 entries, Jan..Dec
  biggestMonth: number; // 0-based
  fees: number; // paid (positive) or earned (negative = rebate)
  funding: number; // received (positive) / paid (negative)
  topMarket: { symbol: string; volume: number; share: number } | null;
  topMarkets: { symbol: string; volume: number }[];
  marketsTraded: number;
  longShare: number; // 0..1 by notional
  closes: number;
  wins: number;
  winRate: number | null;
  bestClose: number | null;
  worstClose: number | null;
  takerShare: number;
  avgLeverage: number | null;
  crossShare: number | null; // share of positions on cross margin
  heat: number[]; // 7x24 fill counts, [weekday*24+hour], UTC, Sunday = 0
  longestStreak: number; // consecutive active days
  longestHoldMs: number | null;
  avgHoldMs: number | null;
  traderType: TraderType;
  realisedPnl: number; // all-time, not limited to the year
  unrealisedPnl: number;
  lifetimePnl: number;
  peers: Peers | null;
  truncated: boolean; // account too active to read in full, figures are partial
};

export type Peers = {
  traders: number; // accounts that traded in the year, at snapshot time
  volumePct: number; // % of traders with less volume
  volumeRank: number;
  winRatePct: number | null; // among traders with 10+ closes
  activeDaysPct: number;
};

export type TraderType = "Newcomer" | "Degen" | "Scalper" | "Diamond Hands" | "Funding Farmer" | "Explorer" | "Steady Hand";

const DAY = 86_400_000;

function longestRun(days: Set<string>) {
  const t = [...days].map((d) => Date.parse(d) / DAY).sort((a, b) => a - b);
  let best = 0, run = 0;
  t.forEach((x, k) => {
    run = k && x - t[k - 1] === 1 ? run + 1 : 1;
    best = Math.max(best, run);
  });
  return best;
}

const n = (s: string) => Number.parseFloat(s) || 0;

export function computeWrapped(input: {
  network: "mainnet" | "testnet";
  account: Account;
  accounts: Account[];
  fills: Fill[];
  positions: Position[];
  funding: Funding[];
  markets: Market[];
  truncated?: boolean;
}): Wrapped {
  const { account, accounts, fills, positions, funding, markets } = input;
  const joinedAtMs = account.registered_at_ms ?? account.created_at_ms;

  const sorted = [...accounts].sort((a, b) => a.created_at_ms - b.created_at_ms);
  const joinRank = sorted.findIndex((a) => a.id === account.id) + 1;

  const days = new Set<string>();
  const heat = Array<number>(7 * 24).fill(0);
  const monthly = Array<number>(12).fill(0);
  const byMarket = new Map<string, number>();
  let volume = 0, fees = 0, long = 0, taker = 0;

  for (const f of fills) {
    const v = n(f.filled_value);
    const d = new Date(f.created_at_ms);
    days.add(d.toISOString().slice(0, 10));
    heat[d.getUTCDay() * 24 + d.getUTCHours()] += 1;
    monthly[d.getUTCMonth()] += v;
    byMarket.set(f.market_id, (byMarket.get(f.market_id) ?? 0) + v);
    volume += v;
    fees -= n(f.realised_pnl_attribution.trade_fee); // API reports fee as negative pnl
    if (f.direction === "Long") long += v;
    if (f.is_taker) taker += v;
  }

  const symbol = new Map(markets.map((m) => [m.id, m.symbol.replace(/-USDT$/, "")]));
  const top = [...byMarket.entries()].sort((a, b) => b[1] - a[1])[0];

  const closed = positions.filter(
    (p) => p.status === "Closed" && p.updated_at_ms >= YEAR_FROM_MS && p.updated_at_ms < YEAR_TO_MS,
  );
  const pnls = closed.map((p) => n(p.realised_pnl));
  const wins = pnls.filter((x) => x > 0).length;

  const levs = closed.map((p) => 1 / n(p.current_imr ?? "0")).filter((x) => Number.isFinite(x) && x > 0);
  const avgLeverage = levs.length ? levs.reduce((a, b) => a + b, 0) / levs.length : null;
  const crossShare = closed.length ? closed.filter((p) => p.current_margin_mode === "Cross").length / closed.length : null;
  const holds = closed.map((p) => p.updated_at_ms - p.created_at_ms).filter((x) => x >= 0);
  const avgHoldMs = holds.length ? holds.reduce((a, b) => a + b, 0) / holds.length : null;
  const totalFunding = funding.reduce((s, x) => s + n(x.payment), 0);

  let traderType: TraderType = "Steady Hand";
  if (!fills.length) traderType = "Newcomer";
  else if (avgLeverage !== null && avgLeverage >= 15) traderType = "Degen";
  else if (avgHoldMs !== null && avgHoldMs < 3_600_000 && fills.length >= 50) traderType = "Scalper";
  else if (avgHoldMs !== null && avgHoldMs > 3 * DAY) traderType = "Diamond Hands";
  else if (totalFunding > 0 && totalFunding > fees) traderType = "Funding Farmer";
  else if (byMarket.size >= 8) traderType = "Explorer";

  return {
    network: input.network,
    year: new Date(YEAR_FROM_MS).getUTCFullYear(),
    accountId: account.id,
    joinedAtMs,
    joinRank,
    totalAccounts: accounts.length,
    activeDays: days.size,
    tradeCount: fills.length,
    volume,
    monthlyVolume: monthly,
    biggestMonth: monthly.indexOf(Math.max(...monthly)),
    fees,
    funding: totalFunding,
    topMarket: top ? { symbol: symbol.get(top[0]) ?? "?", volume: top[1], share: volume ? top[1] / volume : 0 } : null,
    topMarkets: [...byMarket.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([id, v]) => ({ symbol: symbol.get(id) ?? "?", volume: v })),
    marketsTraded: byMarket.size,
    longShare: volume ? long / volume : 0,
    closes: closed.length,
    wins,
    winRate: closed.length ? wins / closed.length : null,
    bestClose: pnls.length ? Math.max(...pnls) : null,
    worstClose: pnls.length ? Math.min(...pnls) : null,
    takerShare: volume ? taker / volume : 0,
    avgLeverage,
    crossShare,
    heat,
    longestStreak: longestRun(days),
    longestHoldMs: holds.length ? Math.max(...holds) : null,
    avgHoldMs,
    traderType,
    realisedPnl: n(account.realised_pnl),
    unrealisedPnl: n(account.unrealised_pnl),
    lifetimePnl: n(account.realised_pnl) + n(account.unrealised_pnl),
    peers: null,
    truncated: input.truncated ?? false,
  };
}
