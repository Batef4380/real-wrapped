/**
 * Reads every account on a network once and stores the sorted distributions that the percentile
 * cards compare against. Run: npm run snapshot -- mainnet|testnet
 */
import { mkdir, writeFile } from "node:fs/promises";
import { Network, allAccounts, fillsOf, hasActivity, positionsOf } from "../lib/real";
import { MIN_CLOSES, Snapshot } from "../lib/snapshot";
import { computeWrapped } from "../lib/stats";

const network = process.argv[2] as Network;
if (network !== "mainnet" && network !== "testnet") {
  console.error("usage: npm run snapshot -- mainnet|testnet");
  process.exit(1);
}

const PARALLEL = 3;

async function main() {
  const accounts = await allAccounts(network);
  console.log(`${network}: ${accounts.length} accounts`);

  const volume: number[] = [], winRate: number[] = [], activeDays: number[] = [];
  let next = 0, done = 0, partial = 0;

  await Promise.all(
    Array.from({ length: PARALLEL }, async () => {
      while (next < accounts.length) {
        const account = accounts[next++];
        try {
          if (await hasActivity(network, account.id)) {
            const [fills, positions] = await Promise.all([fillsOf(network, account.id), positionsOf(network, account.id)]);
            const w = computeWrapped({
              network, account, accounts, fills: fills.rows, positions: positions.rows, funding: [], markets: [],
            });
            if (fills.truncated || positions.truncated) partial++;
            if (w.volume > 0) {
              volume.push(w.volume);
              activeDays.push(w.activeDays);
              if (w.winRate !== null && w.closes >= MIN_CLOSES) winRate.push(w.winRate);
            }
          }
        } catch (e) {
          console.warn(`skip ${account.id.slice(0, 10)}…: ${(e as Error).message}`);
        }
        if (++done % 25 === 0) console.log(`  ${done}/${accounts.length}`);
      }
    }),
  );

  const asc = (a: number, b: number) => a - b;
  const snap: Snapshot = {
    network,
    generatedAt: Date.now(),
    traders: volume.length,
    volume: volume.sort(asc),
    winRate: winRate.sort(asc),
    activeDays: activeDays.sort(asc),
  };
  await mkdir("data", { recursive: true });
  await writeFile(`data/snapshot-${network}.json`, JSON.stringify(snap));
  console.log(`done: ${snap.traders} traders, ${snap.winRate.length} with ${MIN_CLOSES}+ closes, ${partial} partial reads`);
}

main();
