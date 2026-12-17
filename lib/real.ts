export type Network = "mainnet" | "testnet";

export const INDEXER: Record<Network, string> = {
  mainnet: "https://indexer.api.real.xyz",
  testnet: "https://indexer.api.testnet.real.xyz",
};

export const YEAR = 2026;
export const YEAR_FROM_MS = Date.UTC(YEAR, 0, 1);
export const YEAR_TO_MS = Date.UTC(YEAR + 1, 0, 1);

const HEX32 = /^0x[0-9a-fA-F]{64}$/;
const MAX_PAGES = 200;

export function isRealAddress(v: string) {
  return HEX32.test(v);
}

export type Account = {
  id: string;
  address: string | null;
  created_at_ms: number;
  registered_at_ms: number | null;
  realised_pnl: string; // all-time, after fees and funding
  unrealised_pnl: string;
  fees: { maker: { rate: string }; taker: { rate: string } }[];
};

export type Fill = {
  market_id: string;
  direction: "Long" | "Short";
  filled_value: string;
  is_taker: boolean;
  created_at_ms: number;
  realised_pnl_attribution: { trade_pnl: string; trade_fee: string };
};

export type Position = {
  market_id: string;
  status: string;
  realised_pnl: string;
  current_imr: string | null;
  current_margin_mode: string | null;
  created_at_ms: number;
  updated_at_ms: number;
  realised_pnl_attribution: { funding_payments: string };
};

export type Funding = { payment: string; updated_at_ms: number };

export type Market = { id: string; symbol: string };

async function get<T>(network: Network, path: string, params: Record<string, string | number> = {}): Promise<T> {
  const qs = Object.entries(params)
    .map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`)
    .join("&");
  const url = `${INDEXER[network]}${path}${qs ? `?${qs}` : ""}`;
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, { next: { revalidate: 300 } });
    if (res.status === 404) throw new NotFoundError();
    if ((res.status === 429 || res.status >= 500) && attempt < 3) {
      await new Promise((r) => setTimeout(r, 600 * 2 ** attempt));
      continue;
    }
    if (!res.ok) throw new Error(`indexer ${res.status} on ${path}`);
    return res.json();
  }
}

export class NotFoundError extends Error {}

type Params = Record<string, string | number>;
export type Paged<T> = { rows: T[]; truncated: boolean };

async function getPaged<T>(network: Network, path: string, params: Params, maxPages: number): Promise<Paged<T>> {
  const rows: T[] = [];
  let cursor: string | null = null;
  for (let i = 0; i < maxPages; i++) {
    const page: { data: T[]; pagination: { next_cursor: string | null } } = await get(network, path, {
      ...params,
      "p[s]": 1000,
      ...(cursor ? { "p[c]": cursor } : {}),
    });
    rows.push(...page.data);
    cursor = page.pagination.next_cursor;
    if (!cursor) return { rows, truncated: false };
  }
  return { rows, truncated: true };
}

export async function getAll<T>(network: Network, path: string, params: Params = {}) {
  return (await getPaged<T>(network, path, params, MAX_PAGES)).rows;
}

const WINDOW_PAGES = 10; // per month window, so a single very active account cannot stall the request
const CONCURRENCY = 6;

function monthWindows() {
  return Array.from({ length: 12 }, (_, m) => [Date.UTC(YEAR, m, 1), Date.UTC(YEAR, m + 1, 1)] as const);
}

/** Splits the year into monthly windows fetched in parallel; reports whether any window hit its page cap. */
async function getYear<T>(network: Network, path: string, params: Params, fromKey: string, toKey: string): Promise<Paged<T>> {
  const wins = monthWindows();
  const results: Paged<T>[] = new Array(wins.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: CONCURRENCY }, async () => {
      while (next < wins.length) {
        const k = next++;
        results[k] = await getPaged<T>(network, path, { ...params, [fromKey]: wins[k][0], [toKey]: wins[k][1] }, WINDOW_PAGES);
      }
    }),
  );
  return { rows: results.flatMap((r) => r.rows), truncated: results.some((r) => r.truncated) };
}

/** Accepts a REAL address (`0x` + 64 hex). Falls back to treating it as an account id. */
export async function findAccount(network: Network, input: string): Promise<Account> {
  const byAddress = await get<{ data: Account[] }>(network, "/api/v1/accounts", { "f[address]": input });
  if (byAddress.data[0]) return byAddress.data[0];
  const byId = await get<{ data: Account }>(network, `/api/v1/accounts/${input}`);
  return byId.data;
}

export const allAccounts = (n: Network) =>
  getAll<Account>(n, "/api/v1/accounts", { "p[o]": "asc" });

export const markets = (n: Network) => getAll<Market>(n, "/api/v1/markets");

export const fillsOf = (n: Network, id: string) =>
  getYear<Fill>(n, `/api/v1/accounts/${id}/fills`, { "p[o]": "asc" }, "f[created_at_from_ms]", "f[created_at_to_ms]");

export const positionsOf = (n: Network, id: string) =>
  getYear<Position>(n, "/api/v1/positions/historic", { "f[account_ids]": id, "p[o]": "asc" }, "f[created_at_from_ms]", "f[created_at_to_ms]");

export const fundingOf = (n: Network, id: string) =>
  getYear<Funding>(n, "/api/v1/funding-payments", { "f[account_ids]": id, "p[o]": "asc" }, "f[updated_at_from_ms]", "f[updated_at_to_ms]");

export async function hasActivity(n: Network, id: string) {
  const r = await get<{ data: unknown[] }>(n, `/api/v1/accounts/${id}/fills`, {
    "p[s]": 1,
    "f[created_at_from_ms]": YEAR_FROM_MS,
    "f[created_at_to_ms]": YEAR_TO_MS,
  });
  return r.data.length > 0;
}
