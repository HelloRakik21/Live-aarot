// Delivery-zone geography for the hero map. Everything is hand-written: no tiles, no fetched data.
// Coordinates are approximate (lat/lon) and can be corrected here without touching the renderer.

export const LAT0 = 23.757;
export const LON0 = 90.368;
const KX = 111.32 * Math.cos((LAT0 * Math.PI) / 180);
const KY = 110.57;
export const toKm = (lon: number, lat: number): [number, number] => [(lon - LON0) * KX, (lat - LAT0) * KY];

/** Market hub the routes start from (placeholder: Karwan Bazar). */
export const HUB_KM = toKm(90.393, 23.7513);

/** Area centres by area id (lat, lon). */
export const AREA_LL: Record<string, [number, number]> = {
  dhanmondi: [23.7461, 90.3742],
  lalmatia: [23.7561, 90.3703],
  mohammadpur: [23.7662, 90.3589],
  basila: [23.758, 90.3517],
  adabor: [23.7708, 90.361],
  shyamoli: [23.7742, 90.3654],
  rayerbazar: [23.7494, 90.359],
  jigatola: [23.7396, 90.3702],
};
export const areaKm = (id: string): [number, number] | null => {
  const p = AREA_LL[id];
  return p ? toKm(p[1], p[0]) : null;
};

/** Outline of the service zone, lon/lat pairs. */
const ZONE_LL: [number, number][] = [
  [90.34, 23.752], [90.343, 23.764], [90.35, 23.774], [90.36, 23.781], [90.372, 23.782], [90.384, 23.777],
  [90.396, 23.77], [90.403, 23.76], [90.402, 23.748], [90.392, 23.74], [90.38, 23.735], [90.366, 23.733],
  [90.354, 23.736], [90.345, 23.743],
];
export const ZONE_KM = ZONE_LL.map(([lo, la]) => toKm(lo, la));

const a = toKm(90.328, 23.724);
const b = toKm(90.412, 23.791);
export const BOUNDS = { minX: a[0], maxX: b[0], minY: a[1], maxY: b[1] };

export type SceneArea = { id: string; km: [number, number]; active: boolean };

function boxBlur(src: Float32Array, w: number, h: number, r: number) {
  const tmp = new Float32Array(w * h);
  const out = new Float32Array(w * h);
  const n = 2 * r + 1;
  for (let y = 0; y < h; y++) {
    let acc = 0;
    for (let x = -r; x <= r; x++) acc += src[y * w + Math.min(w - 1, Math.max(0, x))];
    for (let x = 0; x < w; x++) {
      tmp[y * w + x] = acc / n;
      acc += src[y * w + Math.min(w - 1, x + r + 1)] - src[y * w + Math.max(0, x - r)];
    }
  }
  for (let x = 0; x < w; x++) {
    let acc = 0;
    for (let y = -r; y <= r; y++) acc += tmp[Math.min(h - 1, Math.max(0, y)) * w + x];
    for (let y = 0; y < h; y++) {
      out[y * w + x] = acc / n;
      acc += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x];
    }
  }
  return out;
}

/** RGBA texture: R = inside the zone, G = (nearest area index + 1) * 28, B = blurred mask for the glow. */
export function buildZoneTexture(areas: SceneArea[]) {
  const W = BOUNDS.maxX - BOUNDS.minX;
  const H = BOUNDS.maxY - BOUNDS.minY;
  const w = 512;
  const h = Math.round((512 * H) / W);
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const ctx = cv.getContext("2d")!;
  ctx.fillStyle = "#000"; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#fff"; ctx.beginPath();
  ZONE_KM.forEach(([x, y], i) => {
    const px = ((x - BOUNDS.minX) / W) * w, py = ((BOUNDS.maxY - y) / H) * h;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  });
  ctx.closePath(); ctx.fill();
  const img = ctx.getImageData(0, 0, w, h).data;
  const mask = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) mask[i] = img[i * 4] > 127 ? 1 : 0;
  let blur = boxBlur(mask, w, h, 14);
  blur = boxBlur(blur, w, h, 14);
  const data = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    const wy = BOUNDS.maxY - ((y + 0.5) / h) * H;
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      let g = 0;
      if (mask[i]) {
        const wx = BOUNDS.minX + ((x + 0.5) / w) * W;
        let best = 1e9, bi = 0;
        for (let k = 0; k < areas.length; k++) {
          const d = (areas[k].km[0] - wx) ** 2 + (areas[k].km[1] - wy) ** 2;
          if (d < best) { best = d; bi = k; }
        }
        g = (bi + 1) * 28;
      }
      data[i * 4] = mask[i] ? 255 : 0;
      data[i * 4 + 1] = g;
      data[i * 4 + 2] = Math.round(blur[i] * 255);
      data[i * 4 + 3] = 255;
    }
  }
  return { w, h, data };
}
