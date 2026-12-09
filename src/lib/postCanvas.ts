import logo from "@/assets/logo.png";
import type { Coupon, PostTemplate } from "./settings";
import type { Product } from "./types";
import { THEMES } from "./postTemplates";
import { taka, toBn } from "./utils";

export type PostSize = "square" | "portrait";
export const SIZES: Record<PostSize, { w: number; h: number; label: string }> = { square: { w: 1080, h: 1080, label: "স্কোয়ার (১:১)" }, portrait: { w: 1080, h: 1350, label: "পোর্ট্রেট (৪:৫)" } };
export type PostData = { t: PostTemplate; size: PostSize; dateLabel: string; products: Product[]; coupon?: Coupon };

const FONT = '"Noto Sans Bengali", Inter, system-ui, sans-serif';
let logoImg: Promise<HTMLImageElement> | undefined;
const loadLogo = () => (logoImg ??= new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = logo; }));

function rr(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) { c.beginPath(); c.roundRect(x, y, w, h, r); }
function wrap(c: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, lh: number, maxLines = 99) {
  const lines: string[] = [];
  for (const para of text.split("\n")) {
    let cur = "";
    for (const w of para.split(/(\s+)/)) { const t = cur + w; if (c.measureText(t).width > maxW && cur.trim()) { lines.push(cur.trim()); cur = w.trimStart(); } else cur = t; }
    lines.push(cur.trim());
  }
  lines.slice(0, maxLines).forEach((l, i) => c.fillText(l, x, y + i * lh));
  return Math.min(lines.length, maxLines) * lh;
}
export const couponText = (c: Coupon) => (c.kind === "percent" ? `${toBn(c.value)}% ছাড়` : c.kind === "amount" ? `${taka(c.value)} ছাড়` : "ডেলিভারি ফ্রি");

export async function renderPost(canvas: HTMLCanvasElement, d: PostData) {
  const { w, h } = SIZES[d.size], th = THEMES[d.t.theme];
  await document.fonts?.load(`700 40px "Noto Sans Bengali"`).catch(() => undefined);
  await document.fonts?.ready;
  canvas.width = w; canvas.height = h;
  const c = canvas.getContext("2d")!;
  const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, th.bg[0]); g.addColorStop(1, th.bg[1]);
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.fillStyle = "rgba(255,255,255,0.06)"; c.beginPath(); c.arc(w - 120, 140, 260, 0, Math.PI * 2); c.fill(); c.beginPath(); c.arc(100, h - 120, 200, 0, Math.PI * 2); c.fill();
  c.textBaseline = "alphabetic"; c.textAlign = "left";
  const P = 72;
  // brand chip
  try { const im = await loadLogo(); rr(c, P, P, 150, 88, 22); c.fillStyle = "#fff"; c.fill(); const s = Math.min(130 / im.width, 70 / im.height); c.drawImage(im, P + 75 - (im.width * s) / 2, P + 44 - (im.height * s) / 2, im.width * s, im.height * s); } catch { /* logo optional */ }
  c.textAlign = "right"; c.fillStyle = th.sub; c.font = `600 30px ${FONT}`; c.fillText(d.dateLabel, w - P, P + 56);
  c.textAlign = "left";
  let y = P + 88 + 90;
  c.fillStyle = th.ink; c.font = `800 82px ${FONT}`; y += wrap(c, d.t.headline, P, y, w - P * 2, 96, 2);
  if (d.t.subline) { c.fillStyle = th.sub; c.font = `500 36px ${FONT}`; y += 8; y += wrap(c, d.t.subline, P, y, w - P * 2, 50, 2); }
  y += 36;
  const footerH = 130, bottom = h - P - footerH;

  if (d.t.kind === "prices") {
    const list = d.products.slice(0, d.size === "square" ? 6 : 8);
    const cols = 2, gap = 24, cw = (w - P * 2 - gap) / cols, rows = Math.ceil(list.length / cols);
    const ch = Math.min(190, (bottom - y - gap * (rows - 1)) / Math.max(rows, 1));
    list.forEach((p, i) => {
      const x = P + (i % cols) * (cw + gap), yy = y + Math.floor(i / cols) * (ch + gap);
      rr(c, x, yy, cw, ch, 28); c.fillStyle = th.card; c.fill();
      c.font = `${Math.round(ch * 0.42)}px ${FONT}`; c.fillStyle = th.ink; c.textAlign = "left"; c.fillText(p.emoji, x + 24, yy + ch * 0.64);
      const tx = x + 24 + ch * 0.62;
      c.fillStyle = th.ink; c.font = `700 ${Math.round(ch * 0.25)}px ${FONT}`; c.fillText(p.bn, tx, yy + ch * 0.36, cw - (tx - x) - 20);
      c.fillStyle = th.sub; c.font = `500 ${Math.round(ch * 0.18)}px ${FONT}`; c.fillText(`প্রতি ${p.unit}`, tx, yy + ch * 0.58, cw - (tx - x) - 20);
      c.fillStyle = th.accent; c.font = `800 ${Math.round(ch * 0.3)}px ${FONT}`; c.fillText(taka(p.price), tx, yy + ch * 0.9);
      if (p.prevPrice && p.prevPrice !== p.price) { c.textAlign = "right"; c.font = `800 ${Math.round(ch * 0.25)}px ${FONT}`; c.fillStyle = p.price < p.prevPrice ? "#86efac" : "#fca5a5"; c.fillText(p.price < p.prevPrice ? "▼" : "▲", x + cw - 22, yy + ch * 0.9); c.textAlign = "left"; }
    });
    if (!list.length) { c.fillStyle = th.sub; c.font = `500 36px ${FONT}`; c.fillText("বাঁ পাশ থেকে পণ্য বাছাই করুন", P, y + 60); }
  } else if (d.t.kind === "offer") {
    const ch = Math.min(420, bottom - y);
    rr(c, P, y, w - P * 2, ch, 40); c.fillStyle = th.card; c.fill();
    c.setLineDash([14, 12]); c.strokeStyle = th.accent; c.lineWidth = 4; rr(c, P + 22, y + 22, w - P * 2 - 44, ch - 44, 28); c.stroke(); c.setLineDash([]);
    c.textAlign = "center";
    c.fillStyle = th.accent; c.font = `800 ${d.coupon ? 150 : 90}px ${FONT}`; c.fillText(d.coupon ? couponText(d.coupon) : "অফার", w / 2, y + ch * 0.42);
    if (d.coupon) {
      c.fillStyle = th.sub; c.font = `500 34px ${FONT}`; c.fillText(d.coupon.minOrder > 0 ? `${taka(d.coupon.minOrder)}-এর বেশি অর্ডারে` : "যেকোনো অর্ডারে", w / 2, y + ch * 0.62);
      const cw = 420; rr(c, w / 2 - cw / 2, y + ch * 0.7, cw, 86, 43); c.fillStyle = th.accent; c.fill(); c.fillStyle = th.accentInk; c.font = `800 46px ${FONT}`; c.fillText(`কোড: ${d.coupon.code}`, w / 2, y + ch * 0.7 + 58);
    }
    c.textAlign = "left";
    if (d.t.body) { c.fillStyle = th.ink; c.font = `500 36px ${FONT}`; wrap(c, d.t.body, P, y + ch + 60, w - P * 2, 52, 3); }
  } else {
    rr(c, P, y, w - P * 2, bottom - y, 36); c.fillStyle = th.card; c.fill();
    c.fillStyle = th.ink; c.font = `600 44px ${FONT}`; wrap(c, d.t.body, P + 44, y + 90, w - P * 2 - 88, 66, 12);
  }
  // footer
  rr(c, P, h - P - 84, w - P * 2, 84, 42); c.fillStyle = th.accent; c.fill();
  c.fillStyle = th.accentInk; c.font = `800 36px ${FONT}`; c.textAlign = "center"; c.fillText(d.t.footer, w / 2, h - P - 28, w - P * 2 - 60); c.textAlign = "left";
}

export function buildCaption(d: PostData) {
  const t = d.t, L: string[] = [`${t.headline}${d.dateLabel ? " · " + d.dateLabel : ""}`];
  if (t.subline) L.push(t.subline);
  L.push("");
  if (t.kind === "prices") d.products.slice(0, d.size === "square" ? 6 : 8).forEach((p) => L.push(`${p.emoji} ${p.bn} (${p.unit}) — ${taka(p.price)}`));
  if (t.kind === "offer" && d.coupon) L.push(`🎁 ${couponText(d.coupon)} · কোড: ${d.coupon.code}`);
  if (t.body) L.push(t.body);
  L.push("", t.footer);
  if (t.hashtags) L.push("", t.hashtags);
  return L.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}
