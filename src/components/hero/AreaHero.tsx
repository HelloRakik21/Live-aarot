import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { animate, motion, useReducedMotion } from "framer-motion";
import { Truck } from "lucide-react";
import { STATUS_LABEL } from "@/lib/rules";
import { useDb } from "@/lib/store";
import { fmtHM } from "@/lib/time";
import { cn, toBn } from "@/lib/utils";
import { MapRenderer } from "./mapGL";
import { HUB_KM, areaKm, type SceneArea } from "./zone";

const LINKS: [string, string][] = [["dhanmondi", "lalmatia"], ["mohammadpur", "adabor"], ["adabor", "shyamoli"]];
const glass = "border border-white/10 bg-[rgba(10,40,22,0.55)] backdrop-blur-[22px]";
const ease = [0.2, 0.8, 0.2, 1] as const;
const HEAD = "আপনার এলাকায় ভোরের তাজা বাজার".split(" ");

type Row = { id: number; area: string; num: string; label: string; open: boolean };

export function AreaHero() {
  const db = useDb();
  const reduce = !!useReducedMotion();
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labelRefs = useRef<(HTMLDivElement | null)[]>([]);
  const rendererRef = useRef<MapRenderer | null>(null);
  const [noGL, setNoGL] = useState(false);
  const [sel, setSel] = useState<string | null>(null);
  const [ready, setReady] = useState(reduce);

  // Areas that exist on the map, in the admin's order.
  const scene = useMemo(() => db.areas.flatMap((a) => { const km = areaKm(a.id); return km ? [{ id: a.id, km, active: a.active } as SceneArea] : []; }).slice(0, 8), [db.areas]);
  const sig = scene.map((a) => a.id + (a.active ? 1 : 0)).join(",");
  const byId = useMemo(() => new Map(db.areas.map((a) => [a.id, a])), [db.areas]);
  const selIdx = sel ? scene.findIndex((a) => a.id === sel) : -1;

  const center = useMemo(() => {
    const pts = [...scene.map((a) => a.km), HUB_KM];
    return [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length] as [number, number];
  }, [scene]);

  // mutable animation state
  const st = useRef({ pan: [0, 0] as [number, number], target: [0, 0] as [number, number], vel: [0, 0] as [number, number], drag: false, last: [0, 0] as [number, number], dirty: true, hot: -1, hotT: -99, sel: -1, ready: false });
  useEffect(() => { st.current.sel = selIdx; st.current.dirty = true; }, [selIdx]);
  useEffect(() => { const s = st.current; const a = sel ? scene.find((x) => x.id === sel) : null; s.target = a ? [a.km[0], a.km[1]] : center; s.dirty = true; }, [sel, scene, center]);

  const events = useMemo(() => {
    const ids = new Set(scene.map((a) => a.id));
    const list = [...db.orders].filter((o) => ids.has(o.addr.areaId) && !["cancelled", "refunded", "refund_processing"].includes(o.status)).sort((a, b) => b.createdAt - a.createdAt);
    if (list.length) return list.map((o) => ({ areaId: o.addr.areaId, area: byId.get(o.addr.areaId)?.bn ?? o.addr.areaName, num: toBn(o.id.replace("AR-", "")), label: STATUS_LABEL[o.status] }));
    return scene.map((a, i) => ({ areaId: a.id, area: byId.get(a.id)?.bn ?? a.id, num: toBn(1051 + i), label: i % 2 ? "পথে" : "অর্ডার গৃহীত" }));
  }, [db.orders, scene, byId]);
  const evRef = useRef(events); evRef.current = events;

  // renderer lifecycle
  useEffect(() => {
    const canvas = canvasRef.current, wrap = wrapRef.current;
    if (!canvas || !wrap || scene.length === 0) return;
    let r: MapRenderer;
    try {
      const links = LINKS.flatMap(([a, b]) => { const i = scene.findIndex((x) => x.id === a), j = scene.findIndex((x) => x.id === b); return i >= 0 && j >= 0 ? [[i, j] as [number, number]] : []; });
      r = new MapRenderer(canvas, scene, links);
    } catch (err) { console.error("hero-gl", String(err)); setNoGL(true); return; }
    rendererRef.current = r;
    const s = st.current;
    s.pan = [...center]; s.target = sel ? (scene.find((x) => x.id === sel)?.km ?? center) : center;
    const resize = () => {
      const w = wrap.clientWidth, h = wrap.clientHeight, wide = window.innerWidth >= 1024;
      r.setSize(w, h, Math.min(window.devicePixelRatio || 1, 2));
      r.cam.zoom = wide ? 9.8 * (720 / Math.max(h, 560)) ** 0.4 : 9.6;
      r.cam.shiftX = wide ? 0.3 : 0; r.cam.fadeX = wide ? 1 : 0;
      s.dirty = true;
      r.render();
    };
    const ro = new ResizeObserver(resize); ro.observe(wrap); resize();

    let raf = 0, t0 = performance.now(), prev = t0, visible = true;
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; s.dirty = true; }); io.observe(wrap);
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (!visible) { prev = now; return; }
      const dt = Math.min(0.05, (now - prev) / 1000); prev = now;
      const el = (now - t0) / 1000;
      const open = reduce ? 1 : Math.min(1, el / 3);
      let moving = open < 1;
      if (!s.drag) {
        const sp = Math.hypot(s.vel[0], s.vel[1]);
        if (sp > 0.001) { s.pan[0] += s.vel[0] * dt; s.pan[1] += s.vel[1] * dt; const f = Math.exp(-dt * 3.2); s.vel[0] *= f; s.vel[1] *= f; moving = true; }
        else { s.vel = [0, 0]; const k = 1 - Math.exp(-dt * 4); const dx = s.target[0] - s.pan[0], dy = s.target[1] - s.pan[1]; if (Math.abs(dx) + Math.abs(dy) > 0.002) { s.pan[0] += dx * k; s.pan[1] += dy * k; moving = true; } }
      } else moving = true;
      s.pan[0] = Math.max(center[0] - 3.4, Math.min(center[0] + 3.4, s.pan[0])); s.pan[1] = Math.max(center[1] - 3, Math.min(center[1] + 3, s.pan[1]));
      const drift = reduce ? 0 : 1;
      r.cam.panX = s.pan[0] + Math.sin(el * 0.05) * 0.06 * drift; r.cam.panY = s.pan[1] + Math.cos(el * 0.04) * 0.04 * drift;
      r.live = { time: reduce ? 0 : el, open, sel: s.sel, hot: s.hot, hotT: s.hotT };
      if (!s.ready && open >= 0.85) { s.ready = true; setReady(true); }
      if (!reduce || s.dirty || moving) { r.render(); s.dirty = false; }
      // labels
      const placed: [number, number][] = [];
      const order = scene.map((_, i) => i).sort((a, b) => (a === s.sel ? -1 : b === s.sel ? 1 : 0));
      for (const i of order) {
        const el2 = labelRefs.current[i]; if (!el2) continue;
        const [x, y] = r.project(scene[i].km[0], scene[i].km[1], 0.04);
        const inside = x > 40 && x < r.w - 40 && y > 24 && y < r.h - 24;
        const clash = placed.some((p) => Math.abs(p[0] - x) < 96 && Math.abs(p[1] - y) < 44);
        const show = inside && !clash;
        if (show) placed.push([x, y]);
        el2.style.transform = `translate(${x}px, ${y}px) translate(-50%, -165%)`;
        el2.style.opacity = show ? "1" : "0";
      }
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); r.dispose(); rendererRef.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig, reduce]);

  // live feed
  const [rows, setRows] = useState<Row[]>([]);
  const nextId = useRef(0);
  const cursor = useRef(3);
  useEffect(() => {
    setRows(events.slice(0, 3).map((e) => ({ id: nextId.current++, area: e.area, num: e.num, label: e.label, open: true })));
    cursor.current = 3;
  }, [events.length > 0]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (reduce) return;
    const iv = setInterval(() => {
      const list = evRef.current; if (!list.length) return;
      const e = list[cursor.current % list.length]; cursor.current++;
      const id = nextId.current++;
      setRows((rs) => [{ id, area: e.area, num: e.num, label: e.label, open: false }, ...rs.map((x, i) => (i >= 2 ? { ...x, open: false } : x))]);
      requestAnimationFrame(() => requestAnimationFrame(() => setRows((rs) => rs.map((x) => (x.id === id ? { ...x, open: true } : x)))));
      setTimeout(() => setRows((rs) => rs.filter((x) => x.open || x.id === id)), 700);
      const idx = scene.findIndex((a) => a.id === e.areaId);
      const rend = rendererRef.current;
      if (idx >= 0 && rend) { st.current.hot = idx; st.current.hotT = rend.live.time; st.current.dirty = true; }
    }, 3600);
    return () => clearInterval(iv);
  }, [reduce, scene]);

  // order counter
  const total = useMemo(() => db.orders.filter((o) => !["cancelled", "refunded"].includes(o.status)).length, [db.orders]);
  const [count, setCount] = useState(reduce ? total : 0);
  useEffect(() => { if (reduce) { setCount(total); return; } const c = animate(count, total, { duration: 1.2, ease: "easeOut", onUpdate: (v) => setCount(Math.round(v)) }); return () => c.stop(); }, [total]); // eslint-disable-line react-hooks/exhaustive-deps

  // drag to pan
  const onDown = (e: React.PointerEvent) => { const s = st.current; s.drag = true; s.last = [e.clientX, e.clientY]; s.vel = [0, 0]; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); };
  const onMove = (e: React.PointerEvent) => {
    const s = st.current, r = rendererRef.current; if (!s.drag || !r) return;
    const k = r.kmPerPx(); const dx = e.clientX - s.last[0], dy = e.clientY - s.last[1]; s.last = [e.clientX, e.clientY];
    s.pan[0] -= dx * k.x; s.pan[1] += dy * k.y; s.vel = [(-dx * k.x) * 40, (dy * k.y) * 40]; s.target = [s.pan[0], s.pan[1]]; s.dirty = true;
  };
  const onUp = () => { const s = st.current; s.drag = false; s.target = [s.pan[0], s.pan[1]]; };
  const onKey = (e: React.KeyboardEvent) => {
    const m: Record<string, [number, number]> = { ArrowLeft: [-0.5, 0], ArrowRight: [0.5, 0], ArrowUp: [0, 0.5], ArrowDown: [0, -0.5] };
    const d = m[e.key]; if (!d) return; e.preventDefault();
    const s = st.current; s.target = [s.target[0] + d[0], s.target[1] + d[1]]; s.dirty = true;
  };

  const pick = useCallback((id: string | null) => setSel((cur) => (cur === id ? null : id)), []);

  const slot = db.settings.slots.find((s) => s.active)?.label ?? "সকাল";
  const activeCount = db.areas.filter((a) => a.active).length;
  const pre = (i: number) => (reduce ? {} : { initial: { opacity: 0, y: 14, filter: "blur(10px)" }, animate: { opacity: 1, y: 0, filter: "blur(0px)" }, transition: { type: "spring" as const, stiffness: 90, damping: 18, delay: 0.5 + i * 0.12 } });

  return (
    <section aria-labelledby="hero-h" className="relative isolate overflow-hidden bg-[#06150A] text-[#F2F8F3] lg:rounded-b-[2rem]">
      <div className="flex flex-col lg:min-h-[720px]">
        <div className="relative z-10 px-4 pb-6 pt-12 sm:px-8 lg:flex lg:flex-1 lg:items-center lg:pb-0 lg:px-12">
          <div className="max-w-[560px]">
            <h1 id="hero-h" className="text-[clamp(32px,3.6vw,56px)] font-bold leading-[1.2]">
              {HEAD.map((w, i) => (
                <span key={i} className="mr-[0.25em] inline-block overflow-hidden py-1 align-bottom">
                  <motion.span className="inline-block" initial={reduce ? false : { y: "110%" }} animate={{ y: 0 }} transition={{ duration: 0.7, ease, delay: reduce ? 0 : 0.2 + i * 0.09 }}>{w}</motion.span>
                </span>
              ))}
            </h1>
            <motion.p {...pre(0)} className="mt-4 max-w-[46ch] text-lg leading-8 text-[#F2F8F3]/70">{fmtHM(db.settings.cutoff)} এর মধ্যে অর্ডার দিন, {slot} আপনার দরজায় পৌঁছে দেব।</motion.p>
            <motion.div {...pre(1)} className="mt-6 flex flex-wrap gap-3">
              <Link to="/products" className="inline-flex h-12 items-center rounded-full bg-[#3DDC6B] px-6 text-base font-bold text-[#06150A] transition-colors hover:bg-[#6FE88F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">অর্ডার করুন</Link>
            </motion.div>
            <motion.dl {...pre(2)} className="mt-6 grid grid-cols-3 gap-4 border-t border-white/10 pt-5">
              {[[toBn(activeCount), "ডেলিভারি এলাকা"], [toBn(count), "এ পর্যন্ত অর্ডার"], [slot, "ডেলিভারির সময়"]].map(([v, l]) => (
                <div key={l}><dt className="text-sm text-[#F2F8F3]/60">{l}</dt><dd className="mt-0.5 text-xl font-bold tabular-nums leading-7 sm:text-2xl">{v}</dd></div>
              ))}
            </motion.dl>
          </div>
        </div>

        <div ref={wrapRef} aria-hidden onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} className={cn("relative z-0 h-[320px] cursor-grab touch-pan-y active:cursor-grabbing lg:absolute lg:inset-0 lg:h-auto", noGL && "bg-[radial-gradient(60%_70%_at_70%_50%,rgba(61,220,107,0.22),transparent)]")}>
          {!noGL && <canvas ref={canvasRef} className="absolute inset-0 size-full" />}
          {scene.map((a, i) => (
            <div key={a.id} ref={(el) => { labelRefs.current[i] = el; }} style={{ opacity: 0 }} className={cn("pointer-events-none absolute left-0 top-0 whitespace-nowrap rounded-full px-3 py-1 text-sm font-semibold transition-opacity duration-300", glass, sel === a.id && "border-[#FFB45E]/60 text-[#FFB45E]", !a.active && "text-white/50", !ready && "!opacity-0")}>{byId.get(a.id)?.bn}</div>
          ))}
        </div>

        <div className="relative z-10 flex flex-col gap-4 px-4 pb-6 pt-4 sm:px-8 lg:flex-row lg:items-end lg:justify-between lg:px-12">
          <div className={cn("w-full rounded-2xl p-4 lg:w-[340px]", glass)}>
            <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold text-[#F2F8F3]/70"><Truck size={16} aria-hidden /><span className="relative inline-flex size-2"><span className="size-2 rounded-full bg-[#FFB45E]" /></span>লাইভ</h2>
            <ul aria-label="লাইভ ডেলিভারি আপডেট" className="flex h-[108px] flex-col overflow-hidden">
              {rows.map((r) => (
                <li key={r.id} className="grid transition-[grid-template-rows,opacity] duration-500 ease-[cubic-bezier(.2,.8,.2,1)]" style={{ gridTemplateRows: r.open ? "1fr" : "0fr", opacity: r.open ? 1 : 0 }}>
                  <div className="overflow-hidden"><p className="py-1.5 text-[15px] leading-6"><span className="font-semibold">{r.area} · #{r.num}</span> <span className="text-[#FFB45E]">{r.label}</span></p></div>
                </li>
              ))}
            </ul>
          </div>
          <div role="group" aria-label="এলাকা বাছুন" className="flex flex-wrap gap-2 lg:max-w-[640px] lg:justify-end">
            {db.areas.map((a) => (
              <button key={a.id} type="button" aria-pressed={sel === a.id} disabled={!scene.some((x) => x.id === a.id)} onClick={() => pick(a.id)} className={cn("inline-flex h-11 items-center gap-1.5 rounded-full px-4 text-[15px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:opacity-40", glass, sel === a.id ? "!border-[#FFB45E]/70 !bg-[#FFB45E] text-[#06150A]" : "hover:bg-white/10", !a.active && "text-white/60")}>
                {a.bn}{a.active && a.charge === 0 && <span className={cn("text-xs font-bold", sel === a.id ? "text-[#06150A]/70" : "text-[#3DDC6B]")}>ফ্রি</span>}
              </button>
            ))}
          </div>
        </div>
      </div>

    </section>
  );
}
