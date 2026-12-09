import siteLogo from "@/assets/logo.png";
import { productImage } from "./productImage";
import { SIZES } from "./postTemplates";
import type { Coupon, PostTemplate } from "./settings";
import type { Product } from "./types";
import { taka, toBn } from "./utils";

export type PostData = { t: PostTemplate; dateLabel: string; products: Product[]; coupon?: Coupon; areaText: string };

const FONT = '"Noto Sans Bengali", Inter, system-ui, sans-serif';
const cache = new Map<string, Promise<HTMLImageElement | null>>();
const loadImg = (src: string) => {
  if (!src) return Promise.resolve(null);
  let p = cache.get(src);
  if (!p) { p = new Promise((res) => { const i = new Image(); if (!src.startsWith("data:")) i.crossOrigin = "anonymous"; i.onload = () => res(i); i.onerror = () => res(null); i.src = src; }); cache.set(src, p); }
  return p;
};
const shade = (hex: string, amt: number) => { const m = /^#?([0-9a-f]{6})$/i.exec(hex); if (!m) return hex; const n = parseInt(m[1], 16); const f = (v: number) => Math.max(0, Math.min(255, Math.round(v + (amt < 0 ? v : 255 - v) * amt))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };
const lum = (hex: string) => { const m = /^#?([0-9a-f]{6})$/i.exec(hex); if (!m) return 0; const n = parseInt(m[1], 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; };
export const couponText = (c: Coupon) => (c.kind === "percent" ? `${toBn(c.value)}% ছাড়` : c.kind === "amount" ? `${taka(c.value)} ছাড়` : "ডেলিভারি ফ্রি");
const unitShort = (u: string) => u.replace(/^1\s+/, "");
const priceLine = (p: Product) => `${taka(p.price)}/${unitShort(p.unit)}`;
const off = (p: Product) => (p.regularPrice && p.regularPrice > p.price ? Math.round((1 - p.price / p.regularPrice) * 100) : 0);

type C = CanvasRenderingContext2D;
const rr = (c: C, x: number, y: number, w: number, h: number, r: number) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
function cover(c: C, im: HTMLImageElement, x: number, y: number, w: number, h: number, r = 0) {
  c.save(); rr(c, x, y, w, h, r); c.clip();
  const s = Math.max(w / im.width, h / im.height); c.drawImage(im, x + (w - im.width * s) / 2, y + (h - im.height * s) / 2, im.width * s, im.height * s); c.restore();
}
function wrap(c: C, text: string, x: number, y: number, maxW: number, lh: number, maxLines = 99) {
  const lines: string[] = [];
  for (const para of text.split("\n")) { let cur = ""; for (const w of para.split(/(\s+)/)) { const t = cur + w; if (c.measureText(t).width > maxW && cur.trim()) { lines.push(cur.trim()); cur = w.trimStart(); } else cur = t; } lines.push(cur.trim()); }
  lines.slice(0, maxLines).forEach((l, i) => c.fillText(l, x, y + i * lh));
  return Math.min(lines.length, maxLines) * lh;
}
function fit(c: C, text: string, weight: number, size: number, maxW: number, min = 18) { let s = size; do { c.font = `${weight} ${s}px ${FONT}`; s -= 2; } while (c.measureText(text).width > maxW && s > min); }
async function thumb(c: C, p: Product, x: number, y: number, w: number, h: number, r: number, bg = "#f4f4f5") {
  rr(c, x, y, w, h, r); c.fillStyle = bg; c.fill();
  const src = productImage(p.id), im = src ? await loadImg(src) : null;
  if (im) cover(c, im, x, y, w, h, r);
  
}
function discountBadge(c: C, p: Product, xRight: number, y: number, k: number) {
  const d = off(p); if (!d) return;
  const t = `-${toBn(d)}%`; c.font = `800 ${Math.round(24 * k)}px ${FONT}`; const w = c.measureText(t).width + 24 * k;
  rr(c, xRight - w, y, w, 40 * k, 20 * k); c.fillStyle = "#dc2626"; c.fill(); c.fillStyle = "#fff"; c.textAlign = "center"; c.fillText(t, xRight - w / 2, y + 29 * k); c.textAlign = "left";
}

export async function renderPost(canvas: HTMLCanvasElement, d: PostData) {
  const { t } = d, { w: W, h: H } = SIZES[t.size], k = W / 1080;
  await document.fonts?.load(`700 40px "Noto Sans Bengali"`).catch(() => undefined);
  await document.fonts?.ready;
  canvas.width = W; canvas.height = H;
  const c = canvas.getContext("2d")!; c.textBaseline = "alphabetic"; c.textAlign = "left";
  const show = (k2: "badge" | "headline" | "subline" | "cta") => !t.hide.includes(k2) && !!t[k2];
  const dark = lum(t.primary) < 0.55, ink = dark ? "#ffffff" : "#1c1917", sub = dark ? "rgba(255,255,255,0.78)" : "rgba(28,25,23,0.7)";
  const wide = W > H, P = 56 * k;
  const logoIm = await loadImg(t.logo || siteLogo), headerIm = t.header ? await loadImg(t.header) : null;
  const L = t.layout;
  const single = L === "photo" || L === "editorial" || L === "sale" || L === "split";
  const p0 = d.products[0];
  const pImg = single && p0 && productImage(p0.id) ? await loadImg(productImage(p0.id)!) : null;

  // ── background ──
  if (L === "night") c.fillStyle = "#0b1220"; else if (L === "menu") c.fillStyle = "#171717"; else if (L === "editorial") c.fillStyle = "#f6ecd9"; else {
    const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, t.primary); g.addColorStop(1, shade(t.primary, L === "sale" || L === "photo" || L === "split" ? -0.45 : 0.25)); c.fillStyle = g;
  }
  c.fillRect(0, 0, W, H);

  const footerH = 118 * k;
  const brandChip = (x: number, y: number) => { rr(c, x, y, 150 * k, 80 * k, 20 * k); c.fillStyle = "#fff"; c.fill(); if (logoIm) { const s = Math.min(130 * k / logoIm.width, 62 * k / logoIm.height); c.drawImage(logoIm, x + 75 * k - logoIm.width * s / 2, y + 40 * k - logoIm.height * s / 2, logoIm.width * s, logoIm.height * s); } };
  const badge = (xRight: number, y: number) => {
    if (!show("badge")) return; c.font = `700 ${28 * k}px ${FONT}`; const tw = c.measureText(t.badge).width + 40 * k;
    rr(c, xRight - tw, y, tw, 52 * k, 26 * k); c.fillStyle = t.accent; c.fill(); c.fillStyle = lum(t.accent) > 0.55 ? "#1c1917" : "#fff"; c.textAlign = "center"; c.fillText(t.badge, xRight - tw / 2, y + 36 * k); c.textAlign = "left";
  };
  const footer = (light = false) => {
    const y = H - footerH, fg = light ? "#fff" : L === "menu" || L === "night" ? "#fff" : ink;
    c.fillStyle = L === "editorial" ? "#1c1917" : light ? "rgba(0,0,0,0.5)" : "rgba(0,0,0,0.28)"; if (!wide) c.fillRect(0, y, W, footerH);
    const mid = y + footerH / 2;
    let x = P;
    if (show("cta")) { c.font = `800 ${32 * k}px ${FONT}`; const tw = Math.min(c.measureText(t.cta).width + 56 * k, W * 0.42); rr(c, x, mid - 33 * k, tw, 66 * k, 33 * k); c.fillStyle = "#fff"; c.fill(); c.fillStyle = "#111"; c.textAlign = "center"; c.fillText(t.cta, x + tw / 2, mid + 11 * k, tw - 30 * k); c.textAlign = "left"; x += tw + 24 * k; }
    c.fillStyle = L === "editorial" ? "#fff" : fg; c.font = `800 ${34 * k}px ${FONT}`; c.fillText(t.phone || t.brand, x, mid + (d.areaText ? -2 * k : 12 * k), W - x - P);
    if (d.areaText) { c.font = `500 ${22 * k}px ${FONT}`; c.globalAlpha = 0.8; c.fillText(d.areaText, x, mid + 28 * k, W - x - P); c.globalAlpha = 1; }
    if (t.phone && !wide) { c.textAlign = "right"; c.font = `600 ${26 * k}px ${FONT}`; c.globalAlpha = 0.85; c.fillText(t.brand, W - P, mid + 10 * k); c.globalAlpha = 1; c.textAlign = "left"; }
  };

  // ── header for list layouts ──
  const header = (): number => {
    const hh = (wide ? 190 : 300) * k;
    if (headerIm) { cover(c, headerIm, 0, 0, W, hh); c.fillStyle = "rgba(0,0,0,0.38)"; c.fillRect(0, 0, W, hh); }
    brandChip(P, P * 0.8); badge(W - P, P * 0.8 + 14 * k);
    c.textAlign = "center"; let y = P * 0.8 + 80 * k + 64 * k;
    if (show("headline")) { c.fillStyle = L === "menu" || L === "night" || headerIm ? "#fff" : ink; fit(c, t.headline, 800, (wide ? 56 : 72) * k, W - P * 2); c.fillText(t.headline, W / 2, y); y += 56 * k; }
    if (show("subline")) { c.fillStyle = L === "menu" || L === "night" || headerIm ? "rgba(255,255,255,0.8)" : sub; fit(c, t.subline, 500, 32 * k, W - P * 2); c.fillText(t.subline, W / 2, y); y += 28 * k; }
    if (d.dateLabel) { c.font = `600 ${24 * k}px ${FONT}`; const tw = c.measureText(d.dateLabel).width + 48 * k; rr(c, W / 2 - tw / 2, y + 10 * k, tw, 44 * k, 22 * k); c.fillStyle = "rgba(255,255,255,0.18)"; c.fill(); c.fillStyle = L === "menu" || L === "night" || headerIm || dark ? "#fff" : ink; c.fillText(d.dateLabel, W / 2, y + 41 * k); y += 70 * k; }
    c.textAlign = "left"; return Math.max(y, hh) + 14 * k;
  };

  if (L === "grid" || L === "night") {
    const top = header(), bottom = H - footerH - 24 * k, list = d.products.slice(0, wide ? 4 : 6);
    const cols = wide ? 4 : 3, gap = 22 * k, cw = (W - P * 2 - gap * (cols - 1)) / cols, rows = Math.max(1, Math.ceil(list.length / cols)), ch = (bottom - top - gap * (rows - 1)) / rows;
    for (let i = 0; i < list.length; i++) {
      const p = list[i], x = P + (i % cols) * (cw + gap), y = top + Math.floor(i / cols) * (ch + gap);
      rr(c, x, y, cw, ch, 26 * k); c.fillStyle = "#fff"; c.fill();
      const ih = ch * 0.64; await thumb(c, p, x + 10 * k, y + 10 * k, cw - 20 * k, ih, 18 * k);
      discountBadge(c, p, x + cw - 18 * k, y + 20 * k, k);
      c.fillStyle = "#1c1917"; c.textAlign = "center"; fit(c, p.bn, 700, 30 * k, cw - 20 * k); c.fillText(p.bn, x + cw / 2, y + ih + 46 * k);
      c.fillStyle = shade(t.primary, 0); fit(c, priceLine(p), 800, 34 * k, cw - 20 * k); c.fillText(priceLine(p), x + cw / 2, y + ih + 86 * k);
      if (off(p)) { c.fillStyle = "#a1a1aa"; c.font = `500 ${22 * k}px ${FONT}`; const s = taka(p.regularPrice!); c.fillText(s, x + cw / 2, y + ih + 112 * k); const sw = c.measureText(s).width; c.fillRect(x + cw / 2 - sw / 2, y + ih + 105 * k, sw, 2); }
      c.textAlign = "left";
    }
    if (!list.length) { c.fillStyle = sub; c.font = `500 ${34 * k}px ${FONT}`; c.fillText("পণ্য বাছাই করুন", P, top + 60 * k); }
    footer();
  } else if (L === "rows") {
    const top = header(), bottom = H - footerH - 24 * k, list = d.products.slice(0, 6), gap = 16 * k, rh = Math.min(150 * k, (bottom - top - gap * (list.length - 1)) / Math.max(list.length, 1));
    for (let i = 0; i < list.length; i++) {
      const p = list[i], y = top + i * (rh + gap);
      rr(c, P, y, W - P * 2, rh, 24 * k); c.fillStyle = "#fff"; c.fill();
      await thumb(c, p, P + 12 * k, y + 12 * k, rh - 24 * k, rh - 24 * k, 16 * k);
      const tx = P + rh + 8 * k; c.fillStyle = "#1c1917"; fit(c, p.bn, 700, 40 * k, W - tx - 300 * k); c.fillText(p.bn, tx, y + rh * 0.48);
      c.fillStyle = "#71717a"; c.font = `500 ${26 * k}px ${FONT}`; c.fillText(`প্রতি ${unitShort(p.unit)}`, tx, y + rh * 0.78);
      c.textAlign = "right"; c.fillStyle = t.primary; fit(c, taka(p.price), 800, 50 * k, 240 * k); c.fillText(taka(p.price), W - P - 28 * k, y + rh * 0.58); c.textAlign = "left";
      if (off(p)) discountBadge(c, p, W - P - 24 * k, y + 10 * k, k * 0.8);
    }
    footer();
  } else if (L === "menu") {
    const top = header(), list = d.products.slice(0, 8), rh = Math.min(92 * k, (H - footerH - 40 * k - top) / Math.max(list.length, 1));
    list.forEach((p, i) => {
      const y = top + i * rh + rh * 0.62; c.fillStyle = "#f5f0e6"; fit(c, `${p.bn} (${unitShort(p.unit)})`, 600, 36 * k, W * 0.55); const lab = `${p.bn} (${unitShort(p.unit)})`; c.fillText(lab, P + 10 * k, y);
      const lw = c.measureText(lab).width; c.textAlign = "right"; c.fillStyle = t.accent; fit(c, taka(p.price), 800, 40 * k, 220 * k); const pw = c.measureText(taka(p.price)).width; c.fillText(taka(p.price), W - P - 10 * k, y);
      c.fillStyle = "rgba(245,240,230,0.35)"; c.textAlign = "left"; for (let x = P + 10 * k + lw + 14 * k; x < W - P - pw - 24 * k; x += 12 * k) c.fillRect(x, y - 4 * k, 3 * k, 3 * k);
    });
    footer();
  } else if (single) {
    if (!p0) { c.fillStyle = ink; c.font = `600 ${40 * k}px ${FONT}`; c.fillText("একটি পণ্য বাছাই করুন", P, H / 2); footer(); }
    else if (L === "photo") {
      if (pImg) cover(c, pImg, 0, 0, W, H);
      const g = c.createLinearGradient(0, H * 0.4, 0, H); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,0.85)"); c.fillStyle = g; c.fillRect(0, 0, W, H);
      brandChip(P, P); badge(W - P, P + 14 * k);
      c.fillStyle = "#fff"; let y = H - footerH - 190 * k; if (show("headline")) { fit(c, t.headline, 700, 40 * k, W - P * 2); c.globalAlpha = 0.85; c.fillText(t.headline, P, y); c.globalAlpha = 1; y += 80 * k; }
      fit(c, p0.bn, 800, 96 * k, W - P * 2); c.fillText(p0.bn, P, y); c.fillStyle = t.accent; fit(c, priceLine(p0), 800, 70 * k, W - P * 2); c.fillText(priceLine(p0), P, y + 80 * k);
      footer(true);
    } else if (L === "editorial") {
      const iw = wide ? W * 0.45 : W - P * 2, ih = wide ? H - P * 2 : H * 0.5, ix = wide ? W - P - iw : P, iy = wide ? P : P + 100 * k;
      if (pImg) cover(c, pImg, ix, iy, iw, ih, 28 * k);
      discountBadge(c, p0, ix + iw - 20 * k, iy + 20 * k, k * 1.2);
      if (!wide) { brandChip(P, P * 0.6); badge(W - P, P * 0.6 + 14 * k); }
      const tx = P, ty = wide ? P + 60 * k : iy + ih + 90 * k, tw = wide ? W * 0.45 : W - P * 2;
      c.fillStyle = "#78350f"; if (show("headline")) { c.font = `700 ${26 * k}px ${FONT}`; c.fillText(t.headline.toUpperCase(), tx, ty - 56 * k, tw); }
      c.fillStyle = "#1c1917"; fit(c, p0.bn, 800, 92 * k, tw); c.fillText(p0.bn, tx, ty + 30 * k);
      c.fillStyle = t.primary; fit(c, priceLine(p0), 800, 56 * k, tw); c.fillText(priceLine(p0), tx, ty + 100 * k);
      if (show("subline")) { c.fillStyle = "#57534e"; c.font = `500 ${28 * k}px ${FONT}`; wrap(c, t.subline, tx, ty + 150 * k, tw, 38 * k, 2); }
      footer();
    } else if (L === "sale") {
      brandChip(P, P); 
      if (show("badge")) { c.save(); c.translate(W - P - 150 * k, 170 * k); c.rotate(0.14); fit(c, t.badge, 800, 64 * k, W * 0.5, 22); const bw = c.measureText(t.badge).width + 70 * k; rr(c, -bw / 2, -50 * k, bw, 100 * k, 50 * k); c.fillStyle = t.accent; c.fill(); c.fillStyle = lum(t.accent) > 0.55 ? "#7f1d1d" : "#fff"; c.textAlign = "center"; c.fillText(t.badge, 0, 22 * k); c.restore(); c.textAlign = "left"; }
      const iw = Math.min(W - P * 2, H * 0.46), ix = (W - iw) / 2, iy = H * 0.2;
      if (pImg) { c.save(); c.shadowColor = "rgba(0,0,0,0.4)"; c.shadowBlur = 40 * k; rr(c, ix, iy, iw, iw, 36 * k); c.fillStyle = "#fff"; c.fill(); c.restore(); cover(c, pImg, ix, iy, iw, iw, 36 * k); }
      c.textAlign = "center"; c.fillStyle = "#fff"; let y = iy + iw + 90 * k;
      if (show("headline")) { fit(c, t.headline, 800, 68 * k, W - P * 2); c.fillText(t.headline, W / 2, y); y += 72 * k; }
      fit(c, p0.bn, 700, 50 * k, W - P * 2); c.fillText(p0.bn, W / 2, y); y += 84 * k;
      c.fillStyle = t.accent; fit(c, priceLine(p0), 800, 84 * k, W - P * 2); c.fillText(priceLine(p0), W / 2, y);
      if (off(p0)) { c.fillStyle = "rgba(255,255,255,0.7)"; c.font = `500 ${32 * k}px ${FONT}`; c.fillText(`আগে ${taka(p0.regularPrice!)}`, W / 2, y + 48 * k); }
      c.textAlign = "left"; footer(true);
    } else {
      const lw = W * (wide ? 0.5 : 0.52);
      if (pImg) cover(c, pImg, lw, 0, W - lw, H);
      const g = c.createLinearGradient(0, 0, lw + 60 * k, 0); g.addColorStop(0, t.primary); g.addColorStop(0.85, shade(t.primary, -0.4)); g.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g; c.fillRect(0, 0, lw + 60 * k, H);
      brandChip(P, P); c.fillStyle = "#fff"; let y = H * 0.36;
      if (show("headline")) { c.globalAlpha = 0.85; fit(c, t.headline, 600, 36 * k, lw - P * 1.5); c.fillText(t.headline, P, y); c.globalAlpha = 1; y += 90 * k; }
      fit(c, p0.bn, 800, 84 * k, lw - P * 1.5); c.fillText(p0.bn, P, y); y += 84 * k; c.fillStyle = t.accent; fit(c, priceLine(p0), 800, 56 * k, lw - P * 1.5); c.fillText(priceLine(p0), P, y);
      if (show("subline")) { c.fillStyle = "rgba(255,255,255,0.8)"; c.font = `500 ${28 * k}px ${FONT}`; wrap(c, t.subline, P, y + 60 * k, lw - P * 1.5, 38 * k, 3); }
      footer(true);
    }
  } else if (L === "offer") {
    brandChip(P, P); badge(W - P, P + 14 * k);
    let y = P + 80 * k + 100 * k; c.textAlign = "left";
    if (show("headline")) { c.fillStyle = ink; fit(c, t.headline, 800, 84 * k, W - P * 2); c.fillText(t.headline, P, y); y += 60 * k; }
    if (show("subline")) { c.fillStyle = sub; fit(c, t.subline, 500, 34 * k, W - P * 2); c.fillText(t.subline, P, y); y += 40 * k; }
    y += 30 * k; const ch = Math.min(420 * k, H - y - footerH - 70 * k);
    rr(c, P, y, W - P * 2, ch, 40 * k); c.fillStyle = "rgba(255,255,255,0.14)"; c.fill();
    c.setLineDash([14, 12]); c.strokeStyle = t.accent; c.lineWidth = 4; rr(c, P + 20 * k, y + 20 * k, W - P * 2 - 40 * k, ch - 40 * k, 28 * k); c.stroke(); c.setLineDash([]);
    c.textAlign = "center"; c.fillStyle = t.accent; fit(c, d.coupon ? couponText(d.coupon) : "অফার", 800, 150 * k, W - P * 3); c.fillText(d.coupon ? couponText(d.coupon) : "অফার", W / 2, y + ch * 0.46);
    if (d.coupon) {
      c.fillStyle = sub; c.font = `500 ${34 * k}px ${FONT}`; c.fillText(d.coupon.minOrder > 0 ? `${taka(d.coupon.minOrder)}-এর বেশি অর্ডারে` : "যেকোনো অর্ডারে", W / 2, y + ch * 0.62);
      const bw = 440 * k; rr(c, W / 2 - bw / 2, y + ch * 0.7, bw, 86 * k, 43 * k); c.fillStyle = t.accent; c.fill(); c.fillStyle = lum(t.accent) > 0.55 ? "#1c1917" : "#fff"; c.font = `800 ${46 * k}px ${FONT}`; c.fillText(`কোড: ${d.coupon.code}`, W / 2, y + ch * 0.7 + 60 * k);
    }
    c.textAlign = "left"; if (t.body) { c.fillStyle = ink; c.font = `500 ${34 * k}px ${FONT}`; wrap(c, t.body, P, y + ch + 56 * k, W - P * 2, 48 * k, 2); }
    footer();
  } else {
    brandChip(P, P); badge(W - P, P + 14 * k);
    let y = P + 80 * k + 100 * k; if (show("headline")) { c.fillStyle = ink; fit(c, t.headline, 800, 84 * k, W - P * 2); c.fillText(t.headline, P, y); y += 40 * k; }
    rr(c, P, y, W - P * 2, H - y - footerH - 50 * k, 36 * k); c.fillStyle = "rgba(255,255,255,0.14)"; c.fill();
    c.fillStyle = ink; c.font = `600 ${44 * k}px ${FONT}`; wrap(c, t.body, P + 44 * k, y + 100 * k, W - P * 2 - 88 * k, 66 * k, 14);
    footer();
  }
}

export function buildCaption(d: PostData) {
  const t = d.t, L: string[] = [];
  if (!t.hide.includes("headline") && t.headline) L.push(`${t.headline}${d.dateLabel ? " · " + d.dateLabel : ""}`);
  if (!t.hide.includes("subline") && t.subline) L.push(t.subline);
  L.push("");
  const multi = ["grid", "rows", "night", "menu", "photo", "editorial", "sale", "split"].includes(t.layout);
  if (multi) d.products.forEach((p) => L.push(`• ${p.bn} (${p.unit}) — ${taka(p.price)}${off(p) ? ` (আগে ${taka(p.regularPrice!)})` : ""}`));
  if (t.layout === "offer" && d.coupon) L.push(`🎁 ${couponText(d.coupon)} · কোড: ${d.coupon.code}`);
  if (t.body) L.push(t.body);
  if (!t.hide.includes("cta") && t.cta) L.push("", t.cta);
  if (t.phone) L.push(`📞 ${t.phone}`);
  if (d.areaText) L.push(`📍 ${d.areaText}`);
  if (t.hashtags) L.push("", t.hashtags);
  return L.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}
