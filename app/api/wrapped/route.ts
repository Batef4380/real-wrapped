import { NextRequest, NextResponse } from "next/server";
import { Network, NotFoundError, isRealAddress } from "@/lib/real";
import { buildWrapped } from "@/lib/wrapped";

export const maxDuration = 60;

export async function GET(req: NextRequest) {
  const network = req.nextUrl.searchParams.get("network") as Network;
  const input = (req.nextUrl.searchParams.get("address") ?? "").trim();

  if (network !== "mainnet" && network !== "testnet") {
    return NextResponse.json({ error: "network must be mainnet or testnet" }, { status: 400 });
  }
  if (!isRealAddress(input)) {
    return NextResponse.json({ error: "Paste your REAL address (0x + 64 hex characters)." }, { status: 400 });
  }

  try {
    return NextResponse.json(await buildWrapped(network, input));
  } catch (e) {
    if (e instanceof NotFoundError) {
      return NextResponse.json({ error: "No REAL account found for that address on this network." }, { status: 404 });
    }
    return NextResponse.json({ error: "Indexer is unavailable, try again shortly." }, { status: 502 });
  }
}
