import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { LOGO_PATH, LOGO_VIEWBOX } from "@/lib/logo";
import { ordinal, shortAddr, signed, usd, volumePeerLine } from "@/lib/format";
import { Network, isRealAddress } from "@/lib/real";
import type { Wrapped } from "@/lib/stats";
import { buildWrapped } from "@/lib/wrapped";

export const alt = "REAL Wrapped 2026";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const maxDuration = 60;

const font = (name: string) => readFile(path.join(process.cwd(), "assets", "fonts", name));

function Mark({ px, color }: { px: number; color: string }) {
  return (
    <svg width={px} height={px} viewBox={LOGO_VIEWBOX} fill={color}>
      <path d={LOGO_PATH} fillRule="evenodd" />
    </svg>
  );
}

const INK = "#111115";

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", width: 193, padding: "14px 0 14px 18px", borderLeft: "2px solid rgba(0,0,0,.28)" }}>
      <div style={{ fontSize: 20, fontWeight: 500, letterSpacing: 1 }}>{label}</div>
      <div style={{ fontSize: value.length > 7 ? 38 : 48, fontWeight: 600, marginTop: 4 }}>{value}</div>
    </div>
  );
}

function Plate({ d }: { d: Wrapped | null }) {
  const peer = d ? volumePeerLine(d) : null;
  return (
    <div style={{ display: "flex", width: 1120, height: 550, borderRadius: 36, padding: 14, background: "linear-gradient(135deg,#d6d6dd 0%,#8d8d96 40%,#adadb5 70%,#7e7e87 100%)", color: INK, boxShadow: "0 30px 80px rgba(0,0,0,.7)" }}>
      <div style={{ display: "flex", flex: 1, borderRadius: 26, border: "3px solid rgba(0,0,0,.5)", padding: "26px 34px" }}>
        <div style={{ display: "flex", flexDirection: "column", width: 400, justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 26, fontWeight: 600 }}>
            <Mark px={38} color={INK} /> WRAPPED{d ? ` · ${d.network.toUpperCase()}` : ""}
          </div>
          <div style={{ display: "flex", fontSize: 164, fontWeight: 600, lineHeight: 0.9 }}>2026</div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 22, fontWeight: 500 }}>{d ? "TRADER TYPE" : "YOUR YEAR ON REAL"}</div>
            <div style={{ fontSize: d && d.traderType.length > 9 ? 56 : 72, fontWeight: 600, lineHeight: 1 }}>
              {d ? d.traderType.toUpperCase() : "FIND IT"}
            </div>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", width: 580, marginLeft: 38, justifyContent: "center" }}>
          {d ? (
            <div style={{ display: "flex", flexDirection: "column", width: 580 }}>
              <div style={{ display: "flex", flexDirection: "column", background: "rgba(8,8,11,.92)", color: "#f4f4f6", borderRadius: 20, padding: "16px 22px", marginBottom: 18 }}>
                <div style={{ fontSize: 30, fontWeight: 600 }}>{`${ordinal(d.joinRank)} OF ${d.totalAccounts} TO JOIN REAL`.toUpperCase()}</div>
                {peer ? <div style={{ fontSize: 22, color: "#7cf5c8", marginTop: 4 }}>{peer.toUpperCase()}</div> : null}
              </div>
              <div style={{ display: "flex" }}>
                <Stat label="VOLUME" value={usd(d.volume)} />
                <Stat label="WIN RATE" value={d.winRate === null ? "—" : `${Math.round(d.winRate * 100)}%`} />
                <Stat label="ACTIVE DAYS" value={String(d.activeDays)} />
              </div>
              <div style={{ display: "flex", borderTop: "2px solid rgba(0,0,0,.28)" }}>
                <Stat label="TOP MARKET" value={d.topMarket?.symbol ?? "—"} />
                <Stat label="AVG LEVERAGE" value={d.avgLeverage === null ? "—" : `${d.avgLeverage.toFixed(1)}X`} />
                <Stat label="BEST CLOSE" value={d.bestClose === null ? "—" : signed(d.bestClose)} />
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", marginTop: 16, fontSize: 20, fontWeight: 500 }}>
                <span>{shortAddr(d.accountId).toUpperCase()}</span>
                <span>UNOFFICIAL COMMUNITY PROJECT</span>
              </div>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", fontSize: 36, fontWeight: 600, lineHeight: 1.25 }}>
              <span>PASTE YOUR REAL ADDRESS</span>
              <span>SEE YOUR 2026 WRAPPED</span>
              <span style={{ fontSize: 22, fontWeight: 500, marginTop: 24 }}>UNOFFICIAL COMMUNITY PROJECT</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default async function Image({ params }: { params: Promise<{ network: string; id: string }> }) {
  const { network, id } = await params;
  let data: Wrapped | null = null;
  if ((network === "mainnet" || network === "testnet") && isRealAddress(id)) {
    try {
      data = await buildWrapped(network as Network, id);
    } catch {
      data = null; // crawlers still get a branded card
    }
  }
  const [medium, semi] = await Promise.all([font("ChakraPetch-Medium.ttf"), font("ChakraPetch-SemiBold.ttf")]);

  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", alignItems: "center", justifyContent: "center", background: "radial-gradient(circle at 50% 40%, #12352c 0%, #050507 62%)", fontFamily: "Chakra Petch" }}>
        <Plate d={data} />
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Chakra Petch", data: medium, weight: 500, style: "normal" },
        { name: "Chakra Petch", data: semi, weight: 600, style: "normal" },
      ],
    },
  );
}
