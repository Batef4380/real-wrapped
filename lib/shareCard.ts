import { LOGO_BOX, LOGO_PATH } from "./logo";
import { BLURB, ordinal, shortAddr, signed, usd, volumePeerLine } from "./format";
import type { Wrapped } from "./stats";

export const SHARE_W = 1080;
export const SHARE_H = 1920;

function rng(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function fit(ctx: CanvasRenderingContext2D, text: string, family: string, weight: number, maxW: number, start: number) {
  let px = start;
  for (; px > 14; px -= 2) {
    ctx.font = `${weight} ${px}px ${family}`;
    if (ctx.measureText(text).width <= maxW) break;
  }
  return px;
}

/** Draws the final share card at 1080x1920 (story size). Fonts come from the page's next/font variables. */
export async function renderShareCard(d: Wrapped, network = d.network): Promise<HTMLCanvasElement> {
  const css = getComputedStyle(document.documentElement);
  const display = css.getPropertyValue("--font-display").trim() || "sans-serif";
  const mono = css.getPropertyValue("--font-mono").trim() || "monospace";
  await Promise.all([document.fonts.load(`600 100px ${display}`), document.fonts.load(`500 30px ${mono}`), document.fonts.load(`700 30px ${mono}`)]);

  const c = document.createElement("canvas");
  c.width = SHARE_W; c.height = SHARE_H;
  const ctx = c.getContext("2d")!;
  const rand = rng(d.joinRank * 977 + Math.round(d.volume));
  const accent = "#7cf5c8";
  const ink = "#111115";

  // backdrop
  ctx.fillStyle = "#050507"; ctx.fillRect(0, 0, SHARE_W, SHARE_H);
  const glow = ctx.createRadialGradient(540, 700, 80, 540, 700, 900);
  glow.addColorStop(0, "rgba(124,245,200,.22)"); glow.addColorStop(1, "rgba(124,245,200,0)");
  ctx.fillStyle = glow; ctx.fillRect(0, 0, SHARE_W, SHARE_H);

  // metal plate
  const px = 60, py = 80, pw = 960, ph = 1760;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,.7)"; ctx.shadowBlur = 80; ctx.shadowOffsetY = 30;
  ctx.beginPath(); ctx.roundRect(px, py, pw, ph, 56);
  const metal = ctx.createLinearGradient(px, py, px + pw, py + ph);
  metal.addColorStop(0, "#d2d2d9"); metal.addColorStop(0.35, "#8d8d96"); metal.addColorStop(0.62, "#a9a9b1"); metal.addColorStop(1, "#7a7a83");
  ctx.fillStyle = metal; ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.beginPath(); ctx.roundRect(px, py, pw, ph, 56); ctx.clip();
  for (let y = py; y < py + ph; y += 3) {
    ctx.fillStyle = `rgba(${rand() > 0.5 ? "255,255,255" : "0,0,0"},${(rand() * 0.07).toFixed(3)})`;
    ctx.fillRect(px, y, pw, 1.5);
  }
  ctx.lineWidth = 1.2;
  for (let k = 0; k < 46; k++) {
    const x = px + rand() * pw, y = py + rand() * ph, len = 60 + rand() * 260, a = -0.9 + rand() * 0.5;
    ctx.strokeStyle = `rgba(255,255,255,${(0.1 + rand() * 0.22).toFixed(2)})`;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); ctx.stroke();
  }
  ctx.restore();

  ctx.strokeStyle = "rgba(0,0,0,.55)"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.roundRect(px + 30, py + 30, pw - 60, ph - 60, 34); ctx.stroke();

  const logo = new Path2D(LOGO_PATH);
  const drawLogo = (cx: number, cy: number, size: number, fill: string) => {
    ctx.save();
    ctx.translate(cx - size / 2, cy - size / 2);
    ctx.scale(size / LOGO_BOX.w, size / LOGO_BOX.h);
    ctx.translate(-LOGO_BOX.x, -LOGO_BOX.y);
    ctx.fillStyle = fill;
    ctx.fill(logo, "evenodd");
    ctx.restore();
  };

  // oversized engraved watermark, clipped to the plate
  ctx.save();
  ctx.beginPath(); ctx.roundRect(px + 30, py + 30, pw - 60, ph - 60, 34); ctx.clip();
  drawLogo(800, 1180, 980, "rgba(0,0,0,.07)");
  drawLogo(800, 1176, 980, "rgba(255,255,255,.10)");
  ctx.restore();

  const L = 130, R = 950, W = R - L;
  const rule = (y: number) => {
    ctx.fillStyle = "rgba(0,0,0,.6)"; ctx.fillRect(L, y, W, 3);
    ctx.fillStyle = "rgba(255,255,255,.35)"; ctx.fillRect(L, y + 3, W, 2);
  };
  const engrave = (t: string, x: number, y: number, font: string, align: CanvasTextAlign = "left", color = ink) => {
    ctx.font = font; ctx.textAlign = align;
    ctx.fillStyle = "rgba(255,255,255,.5)"; ctx.fillText(t, x, y + 2);
    ctx.fillStyle = color; ctx.fillText(t, x, y);
  };

  // header
  drawLogo(L + 22, 160, 46, "rgba(255,255,255,.5)");
  drawLogo(L + 22, 158, 46, ink);
  engrave("WRAPPED", L + 58, 172, `700 30px ${mono}`);
  engrave(network.toUpperCase(), R, 178, `700 30px ${mono}`, "right");
  rule(204);

  // the year
  const yearPx = fit(ctx, String(d.year), display, 600, W, 420);
  engrave(String(d.year), 540, 204 + yearPx * 0.92, `600 ${yearPx}px ${display}`, "center");
  const yearBottom = 204 + yearPx * 0.92 + 40;
  rule(yearBottom);

  // trader type
  let y = yearBottom + 70;
  engrave("TRADER TYPE", L, y, `500 28px ${mono}`);
  y += 20;
  const typePx = fit(ctx, d.traderType.toUpperCase(), display, 600, W, 150);
  engrave(d.traderType.toUpperCase(), L, y + typePx * 0.9, `600 ${typePx}px ${display}`);
  y += typePx * 0.9 + 52;
  engrave(BLURB[d.traderType].toUpperCase(), L, y, `500 28px ${mono}`);

  // rank + peer plate
  y += 40;
  const peer = volumePeerLine(d);
  const plateH = peer ? 138 : 92;
  ctx.fillStyle = "rgba(8,8,11,.9)";
  ctx.beginPath(); ctx.roundRect(L, y, W, plateH, 22); ctx.fill();
  ctx.textAlign = "center";
  ctx.font = `700 34px ${mono}`; ctx.fillStyle = "#f4f4f6";
  ctx.fillText(`${ordinal(d.joinRank)} OF ${d.totalAccounts} TO JOIN REAL`.toUpperCase(), 540, y + (peer ? 54 : 57));
  if (peer) {
    const t = peer.toUpperCase();
    const px2 = fit(ctx, t, mono, 600, W - 40, 28);
    ctx.font = `600 ${px2}px ${mono}`; ctx.fillStyle = accent;
    ctx.fillText(t, 540, y + 105);
  }
  y += plateH + 42;
  rule(y);

  // stat grid
  const stats: [string, string][] = [
    ["VOLUME", usd(d.volume)],
    ["WIN RATE", d.winRate === null ? "—" : `${Math.round(d.winRate * 100)}%`],
    ["ACTIVE DAYS", String(d.activeDays)],
    ["TOP MARKET", d.topMarket?.symbol ?? "—"],
    ["AVG LEVERAGE", d.avgLeverage === null ? "—" : `${d.avgLeverage.toFixed(1)}X`],
    ["BEST CLOSE", d.bestClose === null ? "—" : signed(d.bestClose)],
  ];
  const cw = W / 3, ch = 128, gy = y + 8;
  stats.forEach(([label, value], k) => {
    const cx = L + (k % 3) * cw, cy = gy + Math.floor(k / 3) * ch;
    engrave(label, cx + 14, cy + 44, `500 24px ${mono}`);
    const vp = fit(ctx, value, display, 600, cw - 28, 62);
    engrave(value, cx + 14, cy + 44 + vp * 0.95 + 8, `600 ${vp}px ${display}`);
    if (k % 3 < 2) { ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.fillRect(cx + cw - 1, cy + 8, 2, ch - 24); }
  });
  y = gy + ch * 2 + 4;
  ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.fillRect(L, gy + ch - 8, W, 2);
  rule(y);

  // lifetime PnL (all time), full-width row
  const pnlColor = d.lifetimePnl < 0 ? "#7d1d1d" : ink;
  engrave("LIFETIME PNL", L + 14, y + 42, `500 24px ${mono}`);
  const pp = fit(ctx, signed(d.lifetimePnl), display, 600, 440, 66);
  engrave(signed(d.lifetimePnl), L + 14, y + 42 + pp * 0.95 + 6, `600 ${pp}px ${display}`, "left", pnlColor);
  engrave(`REALISED ${signed(d.realisedPnl)}`.toUpperCase(), R - 14, y + 62, `500 24px ${mono}`, "right");
  engrave(`OPEN ${signed(d.unrealisedPnl)}`.toUpperCase(), R - 14, y + 98, `500 24px ${mono}`, "right");
  y += 128;
  rule(y);

  // monthly bars
  engrave("YOUR YEAR BY MONTH", L, y + 52, `500 26px ${mono}`);
  const base = 1668, top = y + 90, max = Math.max(...d.monthlyVolume, 1);
  const bw = W / 12;
  d.monthlyVolume.forEach((v, m) => {
    const h = Math.max(4, (v / max) * (base - top));
    ctx.fillStyle = "rgba(17,17,21,.88)";
    ctx.beginPath(); ctx.roundRect(L + m * bw + 8, base - h, bw - 16, h, 3); ctx.fill();
    engrave("JFMAMJJASOND"[m], L + m * bw + bw / 2, base + 36, `600 22px ${mono}`, "center");
  });
  ctx.fillStyle = "rgba(0,0,0,.6)"; ctx.fillRect(L, base, W, 3);

  // footer
  rule(1738);
  engrave(shortAddr(d.accountId).toUpperCase(), L, 1782, `500 24px ${mono}`);
  engrave("UNOFFICIAL COMMUNITY PROJECT", R, 1782, `500 24px ${mono}`, "right");

  return c;
}
