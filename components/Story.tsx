"use client";

import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { signed, usd } from "@/lib/format";
import { renderShareCard } from "@/lib/shareCard";
import { Logo } from "./Logo";
import type { Wrapped } from "@/lib/stats";
import {
  BestWorstCard, CardProps, FeesCard, Intro, LeverageCard, LifetimePnlCard, MarketCard, RhythmCard, StreakCard, TraderCard, VolumeCard, WinRateCard,
} from "./cards";

const DURATION = 7000;
const CARDS: React.ComponentType<CardProps>[] = [
  Intro, VolumeCard, FeesCard, MarketCard, WinRateCard, BestWorstCard, LeverageCard, RhythmCard, StreakCard, LifetimePnlCard, TraderCard,
];

type Share = { url: string; blob: Blob };

function useShareImage(data: Wrapped) {
  const [share, setShare] = useState<Share | null>(null);
  useEffect(() => {
    let url: string | null = null;
    let cancelled = false;
    renderShareCard(data)
      .then((c) => c.toBlob((blob) => {
        if (!blob || cancelled) return;
        url = URL.createObjectURL(blob);
        setShare({ url, blob });
      }, "image/png"))
      .catch(() => {});
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [data]);
  return share;
}

function Arrow({ dir, onClick, disabled }: { dir: "prev" | "next"; onClick: () => void; disabled: boolean }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      aria-label={dir === "prev" ? "Previous card" : "Next card"}
      className="grid size-9 shrink-0 place-items-center rounded-md bg-[var(--line)] transition-colors hover:bg-[#2a2a32] disabled:opacity-25 sm:size-12"
    >
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d={dir === "prev" ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"} />
      </svg>
    </button>
  );
}

export function Story({ data }: { data: Wrapped }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const share = useShareImage(data);
  const last = CARDS.length - 1;

  const next = useCallback(() => setI((x) => Math.min(x + 1, last)), [last]);
  const prev = useCallback(() => setI((x) => Math.max(x - 1, 0)), []);

  useEffect(() => {
    if (paused || i === last) return;
    const t = setTimeout(next, DURATION);
    return () => clearTimeout(t);
  }, [i, paused, last, next]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") next();
      if (e.key === "ArrowLeft") prev();
      if (e.key === " ") { e.preventDefault(); setPaused((p) => !p); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, prev]);

  const file = () => new File([share!.blob], `real-wrapped-${data.year}.png`, { type: "image/png" });

  const save = () => {
    if (!share) return;
    const a = document.createElement("a");
    a.href = share.url;
    a.download = `real-wrapped-${data.year}.png`;
    a.click();
  };

  const text = `My REAL Wrapped ${data.year}: ${data.traderType}, ${usd(data.volume)} traded${data.bestClose !== null ? `, best close ${signed(data.bestClose)}` : ""}.`;

  const send = async () => {
    if (!share) return;
    if (navigator.canShare?.({ files: [file()] })) {
      try {
        await navigator.share({ files: [file()], text });
        return;
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
      }
    }
    window.open(`https://x.com/intent/post?text=${encodeURIComponent(`${text} Unofficial community project.`)}&url=${encodeURIComponent(location.origin)}`, "_blank", "noopener");
  };

  const Card = CARDS[i];
  const btn = "rounded-md bg-[var(--line)] px-4 py-2 transition-colors hover:bg-[#2a2a32] disabled:opacity-40";

  return (
    <main className="grid min-h-dvh place-items-center content-center gap-3 px-3 py-6">
      <div className="flex w-full max-w-[520px] items-center justify-center gap-2 sm:gap-4">
        <Arrow dir="prev" onClick={prev} disabled={i === 0} />
        <div className="grain relative aspect-[9/16] min-w-0 flex-1 overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--panel)] sm:max-w-[400px]">
        <div className="absolute inset-x-5 top-4 z-10 flex gap-1.5">
          {CARDS.map((_, n) => (
            <div key={n} className="h-0.5 flex-1 overflow-hidden rounded bg-[var(--line)]">
              <div
                key={`${n}-${i}`}
                className="h-full bg-[var(--fg)]"
                style={
                  n < i || (n === i && i === last)
                    ? { width: "100%" }
                    : n === i
                      ? { animation: `fill ${DURATION}ms linear forwards`, animationPlayState: paused ? "paused" : "running" }
                      : { width: 0 }
                }
              />
            </div>
          ))}
        </div>

        {i !== last && (
          <div className="pointer-events-none absolute left-5 top-8 z-10 flex items-center gap-1.5 text-[10px] text-[var(--dim)]">
            <Logo size={14} className="text-[var(--fg)]" />
            <span>Wrapped {data.year}</span>
          </div>
        )}

        <AnimatePresence mode="wait">
          <motion.div
            key={i}
            className="absolute inset-0"
            initial={{ opacity: 0, y: 14, filter: "blur(6px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: -10, filter: "blur(4px)" }}
            transition={{ duration: 0.3 }}
          >
            <Card d={data} shareUrl={share?.url ?? null} />
          </motion.div>
        </AnimatePresence>

        {/* classic tap navigation; skipped on the final card so the share image stays interactive */}
        {i !== last && (
          <>
            <button aria-label="Previous card (tap left)" tabIndex={-1} onClick={prev} className="absolute inset-y-12 left-0 z-10 w-1/3" />
            <button aria-label="Next card (tap right)" tabIndex={-1} onClick={next} className="absolute inset-y-12 right-0 z-10 w-2/3" />
          </>
        )}
        </div>
        <Arrow dir="next" onClick={next} disabled={i === last} />
      </div>

      <div className="flex gap-2 text-sm">
        {i === last ? (
          <>
            <button onClick={save} disabled={!share} className={btn}>Save</button>
            <button onClick={send} disabled={!share} className="rounded-md bg-[var(--fg)] px-4 py-2 font-semibold text-black disabled:opacity-40">
              Share card
            </button>
            <button onClick={() => { setI(0); setPaused(false); }} className={btn}>Replay</button>
          </>
        ) : (
          <>
            <button onClick={() => setPaused((p) => !p)} className={btn}>{paused ? "Play" : "Pause"}</button>
            <button onClick={() => setI(last)} className={btn}>Skip to your cards</button>
          </>
        )}
      </div>

      <Link
        href="/"
        className="rounded-md border border-[var(--line)] px-4 py-2 text-sm text-[var(--accent)] transition-colors hover:border-[var(--accent)]"
      >
        Make your own card →
      </Link>
    </main>
  );
}
