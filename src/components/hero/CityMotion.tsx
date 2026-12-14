import { useEffect, useRef } from "react";
import truckUrl from "@/assets/aarot-delivery.webp";

// Road coordinates in the two original pictures. The first part of the route
// is behind the right apartment block and the tree by the crossing.
const roads = {
  wide: {
    width: 1774, height: 887, from: [1652, 587], stop: [1310, 794],
    bend: [1230, 841, 1134, 852, 1036, 852], speed: 201, size: 210,
    mask: "M0 0H1603V626L1571 635L1546 653L1534 684L1541 709L1588 746L1600 811H1774V887H0Z",
  },
  narrow: {
    width: 1122, height: 1402, from: [998, 1012], stop: [846, 1244],
    bend: [822, 1332, 747, 1353, 632, 1353], speed: 140, size: 188,
    mask: "M0 0H955V1128L932 1152L923 1192L940 1220L974 1237V1310H1122V1402H0Z",
  },
};
type Road = typeof roads.wide;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const curve = (a: number, b: number, c: number, d: number, t: number) =>
  a * (1 - t) ** 3 + 3 * b * t * (1 - t) ** 2 + 3 * c * t ** 2 * (1 - t) + d * t ** 3;

function truckPose(road: Road, seconds: number) {
  const { from, stop, bend, speed, size } = road;
  const [x, y] = stop;
  const [x1, y1, x2, y2, x3, y3] = bend;
  const turn = (x - x3) / speed;
  const cycle = 7 + turn + 1 + (x3 + size) / speed;
  const time = (seconds + 5.4) % cycle;
  if (time < 4.2) {
    // Increase apparent speed and size as the van approaches, then brake.
    const t = time / 4.2;
    const u = t * t * (2 - t * t);
    return { x: lerp(from[0], x, u), y: lerp(from[1], y, u), width: size * (.29 + .71 * u), frame: 0, spin: 36 * (1 - u) };
  }
  if (time < 7) return { x, y, width: size, frame: 0, spin: 0 };

  // Pull away from the shop, turn at the intersection and continue straight.
  const elapsed = time - 7;
  const distance = (elapsed < 2 ? elapsed * elapsed / 4 : elapsed - 1) * speed;
  const t = Math.min(1, distance / (x - x3));
  return {
    x: curve(x, x1, x2, x3, t) - Math.max(0, distance - (x - x3)),
    y: curve(y, y1, y2, y3, t),
    width: size * (1 + .12 * (1 - (1 - t) ** 3)),
    frame: Math.round(35 * t * t * (3 - 2 * t)),
    spin: -distance / (size * .083),
  };
}

function drawVan(ctx: CanvasRenderingContext2D, sheet: HTMLImageElement, road: Road, seconds: number) {
  const { x, y, width, frame, spin } = truckPose(road, seconds);
  if (x < -width / 2) return;
  // The sheet holds 36 orthographic renders, from 20° to 90° in 2° steps.
  const angle = (20 + 2 * frame) * Math.PI / 180;
  const sin = Math.sin(angle), cos = Math.cos(angle);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(width / 288, width / 288);
  ctx.save();
  ctx.rotate(-Math.atan2(.2 * cos, sin));
  ctx.scale(76 + 76 * sin, 22 + 12 * cos);
  const shadow = ctx.createRadialGradient(0, 0, .12, 0, 0, 1);
  shadow.addColorStop(0, "rgba(28,25,38,.58)");
  shadow.addColorStop(.58, "rgba(28,25,38,.30)");
  shadow.addColorStop(1, "rgba(28,25,38,0)");
  ctx.fillStyle = shadow;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
  // Project the axles using the same 5.1-unit view and 11.6° elevation
  // as the renders. Add contact shadows underneath each tyre.
  const unit = 288 / 5.1;
  const axles = [-1.548, 1.44];
  for (const axle of axles) {
    for (const z of [-.85, .85]) {
      ctx.save();
      ctx.translate(unit * (axle * sin + z * cos), unit * .201 * (z * sin - axle * cos));
      ctx.scale(23, 6);
      ctx.fillStyle = shadow;
      ctx.fillRect(-1, -1, 2, 2);
      ctx.restore();
    }
  }
  ctx.drawImage(sheet, frame % 6 * 288, Math.floor(frame / 6) * 208, 288, 208, -144, -175, 288, 208);
  // Roll the hub details independently of the body turning.
  for (const axle of axles) {
    ctx.save();
    ctx.transform(sin, -.201 * cos, 0, .98,
      unit * (axle * sin + cos), unit * (.201 * (sin - axle * cos) - .379 * .98));
    ctx.rotate(spin);
    ctx.fillStyle = "#c2c6c9";
    for (let i = 0; i < 5; i++) {
      ctx.rotate(2 * Math.PI / 5);
      ctx.fillRect(6, -1.4, 4, 2.8);
    }
    ctx.restore();
  }
  ctx.restore();
}

// Stagger both wing beats and gliding intervals so the flock doesn't move in sync.
const flock = [[0, 0, 1], [-1.2, -.48, .82], [-1.9, .47, .88], [-2.8, -.21, .66], [-3.9, .31, .76]];
function drawBirds(ctx: CanvasRenderingContext2D, width: number, time: number) {
  const span = Math.min(26, Math.max(14, width * .025));
  const progress = ((time + 2.2) % 17) / 13;
  const lead = progress * (width + span * 6) - span;
  if (lead > width + span * 5) return;
  ctx.save();
  ctx.fillStyle = "#364e63";
  flock.forEach(([dx, dy, scale], i) => {
    const x = lead + span * dx;
    const side = Math.abs(x / width - .5) * 2;
    const baseline = width >= 980 ? 22 : 14;
    const y = baseline + Math.min(span, baseline * 1.18) * dy
      + side * side * span * 1.45 + Math.sin(time * 1.6 + i) * 2;
    const beat = Math.sin(time * (11 + i * .7) + i * 4);
    const lift = .35 + .65 * Math.min(1, Math.max(0, Math.sin(time * 1.9 + i) + .7));
    const tip = beat * lift * 4 - 2;
    ctx.save();
    ctx.translate(x, y - beat * lift);
    ctx.scale(span * scale / 20, span * scale / 20);
    ctx.rotate(Math.cos(time * 1.2 + i) * .16);
    ctx.globalAlpha = .48 + scale * .36;
    ctx.beginPath();
    ctx.moveTo(-10, tip);
    ctx.quadraticCurveTo(-5, tip - 2.5, 0, 0);
    ctx.quadraticCurveTo(5, tip - 2, 10, tip + .8);
    ctx.quadraticCurveTo(5, tip, 1, 1.5);
    ctx.lineTo(-1, 1.8);
    ctx.quadraticCurveTo(-5, tip, -10, tip);
    ctx.fill();
    ctx.restore();
  });
  ctx.restore();
}

export function CityMotion({ paused }: { paused: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const elapsed = useRef(0);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const image = new Image();
    const mobile = matchMedia("(max-width: 639px)");
    let width = 0, height = 0, scale = 1;
    let road = roads.wide, clip = new Path2D(road.mask);
    let raf = 0, prev = 0, visible = false;

    function paint(c: CanvasRenderingContext2D) {
      // Only the sky and street contain animated pixels.
      c.clearRect(0, 0, width, 90);
      c.clearRect(0, height * .5, width, height * .5);
      drawBirds(c, width, elapsed.current);
      if (!image.naturalWidth) return;
      c.save();
      // Match the picture's object-cover, object-bottom and wide-screen cap.
      c.translate((width - road.width * scale) / 2, height - road.height * scale);
      c.scale(scale, scale);
      c.clip(clip);
      drawVan(c, image, road, elapsed.current);
      c.restore();
    }
    const resize = () => {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      const dpr = Math.min(devicePixelRatio, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      road = mobile.matches ? roads.narrow : roads.wide;
      clip = new Path2D(road.mask);
      scale = Math.max(Math.min(width, 1600) / road.width, height / road.height);
      paint(ctx);
    };
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (now - prev < 32) return;
      if (prev) elapsed.current += Math.min(70, now - prev) / 1000;
      prev = now;
      paint(ctx);
    };
    const sync = () => {
      cancelAnimationFrame(raf);
      prev = 0;
      if (visible && !document.hidden && !paused) raf = requestAnimationFrame(tick);
    };
    image.onload = () => paint(ctx);
    image.src = truckUrl;
    const resizeObserver = new ResizeObserver(resize);
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); });
    resizeObserver.observe(canvas);
    observer.observe(canvas);
    document.addEventListener("visibilitychange", sync);
    mobile.addEventListener("change", resize);
    return () => {
      image.onload = null;
      cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      observer.disconnect();
      mobile.removeEventListener("change", resize);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [paused]);

  return <canvas ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-0 size-full" />;
}
