"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { isRealAddress, Network } from "@/lib/real";
import { Logo } from "@/components/Logo";

export default function Home() {
  const router = useRouter();
  const [network, setNetwork] = useState<Network>("mainnet");
  const [value, setValue] = useState("");
  const valid = isRealAddress(value.trim());

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-8 px-4">
      <div>
        <Logo size={52} className="mb-6 text-[var(--fg)] drop-shadow-[0_0_18px_rgba(255,255,255,.35)]" />
        <p className="text-xs text-[var(--dim)]">Unofficial community project</p>
        <h1 className="font-[family-name:var(--font-display)] glow mt-2 text-6xl leading-none">
          REAL<br />Wrapped<br />2026
        </h1>
      </div>

      <div className="flex gap-2" role="tablist" aria-label="Network">
        {(["mainnet", "testnet"] as const).map((n) => (
          <button
            key={n}
            role="tab"
            aria-selected={network === n}
            onClick={() => setNetwork(n)}
            className={`flex-1 rounded-md border px-3 py-2 text-sm transition-colors ${
              network === n ? "border-[var(--accent)] text-[var(--accent)]" : "border-[var(--line)] text-[var(--dim)]"
            }`}
          >
            {n}
          </button>
        ))}
      </div>

      <form
        className="flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (valid) router.push(`/w/${network}/${value.trim()}`);
        }}
      >
        <label htmlFor="addr" className="text-xs text-[var(--dim)]">Your REAL address</label>
        <input
          id="addr"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="0x…"
          spellCheck={false}
          autoComplete="off"
          className="rounded-md border border-[var(--line)] bg-[var(--panel)] px-3 py-3 text-sm normal-case outline-none focus:border-[var(--accent)]"
        />
        <button
          disabled={!valid}
          className="rounded-md bg-[var(--fg)] px-3 py-3 text-sm font-semibold text-black transition-opacity disabled:opacity-30"
        >
          Show my year
        </button>
      </form>

      <p className="text-xs normal-case leading-relaxed text-[var(--dim)]">
        Read-only. We only read public indexer data, we never ask you to connect a wallet or sign anything. Use the
        REAL address shown in the app, not your Ethereum address.
      </p>
    </main>
  );
}
