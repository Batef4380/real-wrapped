import {
  Network, allAccounts, findAccount, fillsOf, fundingOf, markets, positionsOf,
} from "./real";
import { loadSnapshot, peersFor } from "./snapshot";
import { computeWrapped, Wrapped } from "./stats";

/** Shared by the JSON API and the OG image so both read the same numbers. */
export async function buildWrapped(network: Network, input: string): Promise<Wrapped> {
  const account = await findAccount(network, input);
  const [accounts, fills, positions, funding, mkts, snap] = await Promise.all([
    allAccounts(network),
    fillsOf(network, account.id),
    positionsOf(network, account.id),
    fundingOf(network, account.id),
    markets(network),
    loadSnapshot(network),
  ]);
  const wrapped = computeWrapped({
    network,
    account,
    accounts,
    fills: fills.rows,
    positions: positions.rows,
    funding: funding.rows,
    markets: mkts,
    truncated: fills.truncated || positions.truncated || funding.truncated,
  });
  wrapped.peers = peersFor(snap, wrapped);
  return wrapped;
}
