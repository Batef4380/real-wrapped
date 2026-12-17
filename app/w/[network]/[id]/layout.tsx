import type { Metadata } from "next";
import { shortAddr } from "@/lib/format";

type Params = { params: Promise<{ network: string; id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { network, id } = await params;
  const who = /^0x[0-9a-fA-F]{64}$/.test(id) ? shortAddr(id) : "a trader";
  return {
    title: `REAL Wrapped 2026 · ${who}`,
    description: `${who}'s year on REAL ${network}. Unofficial community project.`,
  };
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
