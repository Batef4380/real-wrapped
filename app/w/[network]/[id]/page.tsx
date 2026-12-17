"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "@/components/Logo";
import { Story } from "@/components/Story";
import type { Wrapped } from "@/lib/stats";

export default function WrappedPage() {
  const { network, id } = useParams<{ network: string; id: string }>();
  const [data, setData] = useState<Wrapped | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const ctrl = new AbortController();
    fetch(`/api/wrapped?network=${network}&address=${id}`, { signal: ctrl.signal })
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error);
        setData(j);
      })
      .catch((e) => e.name !== "AbortError" && setError(e.message));
    return () => ctrl.abort();
  }, [network, id]);

  if (error)
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 px-4 text-center">
        <p className="text-sm normal-case">{error}</p>
        <Link href="/" className="text-sm text-[var(--accent)] underline">Back</Link>
      </main>
    );
  if (!data)
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center gap-4 text-xs text-[var(--dim)]" aria-busy>
        <Logo size={44} className="animate-pulse text-[var(--fg)]" />
        Reading the chain…
      </main>
    );
  return <Story data={data} />;
}
