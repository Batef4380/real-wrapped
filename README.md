# REAL Wrapped 2026

A Spotify-Wrapped-style year recap for traders on [REAL](https://real.xyz). Paste a REAL address and flip through ten animated cards: when you joined, volume, fees and funding, favourite market, win rate, best and worst close, leverage, busiest hour, streaks, and a shareable trader-type card. Works for both **mainnet** and **testnet**.

**Live:** https://real-wrapped-omega.vercel.app

> Unofficial community project. Not affiliated with or endorsed by REAL. The REAL name and logo belong to their owners.

## How it works

- Reads only the public, unauthenticated REAL indexer (`indexer.api.real.xyz`, `indexer.api.testnet.real.xyz`). No wallet connection, no signing, no keys.
- **Never ask users to sign anything.** REAL derives a trader's wallet from their sign-in signature, so a signature is effectively key material. That is why the app takes a REAL address (`0x` + 64 hex) or account id instead of an Ethereum address.
- `lib/stats.ts` turns fills, closed positions and funding payments into the numbers on the cards.
- Percentile lines ("more volume than 62.5% of traders") compare against a pre-computed snapshot in `data/`.
- The final card is drawn on a canvas at 1080x1920 (`lib/shareCard.ts`). Each address also gets a server-rendered 1200x630 link preview (`app/w/[network]/[id]/opengraph-image.tsx`).

Very active accounts (bots) are read in monthly windows with a page cap, so their figures can be partial; the intro card says so.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
```

No environment variables are needed.

### Refresh the percentile snapshot

```bash
npm run snapshot -- mainnet
npm run snapshot -- testnet   # slow: it reads every account, including bots
```

This rewrites `data/snapshot-<network>.json`. Commit the result and redeploy.

## Stack

Next.js 15 (App Router), TypeScript, Tailwind CSS 4, Framer Motion. Fonts: Chakra Petch and JetBrains Mono (SIL OFL).

## License

MIT, see [LICENSE](LICENSE).
