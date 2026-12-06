import { useState } from "react";
import { selectArea } from "@/lib/actions";
import { useDb } from "@/lib/store";
import map from "@/lib/areaMap.json";

// Poster-style delivery map. Road lines are real OpenStreetMap data (© OpenStreetMap contributors, ODbL),
// pre-rendered to SVG. Area shapes are nearest-centre regions, not official boundaries.
type Region = { cell: string; c: [number, number]; major: string; minor: string };
const REGIONS = map.areas as unknown as Record<string, Region>;
const BG = "var(--map-road)"; // brand green (lighter in dark mode), used for road lines and labels only
const ACCENT = "#F39C12"; // logo orange

export function AreaMap({ onPick }: { onPick?: () => void }) {
  const db = useDb();
  const [hover, setHover] = useState<string | null>(null);
  const sel = db.device.areaId;
  const pick = (id: string) => { selectArea(id); onPick?.(); };
  const list = db.areas.filter((a) => REGIONS[a.id]);
  return (
    <svg viewBox={`0 0 ${map.w} ${map.h}`} role="group" aria-label="ডেলিভারি এলাকার ম্যাপ" className="h-full max-h-[34rem] w-full rounded-2xl">
      {list.map((a) => {
        const r = REGIONS[a.id];
        const on = hover === a.id || sel === a.id;
        return (
          <g
            key={a.id}
            role="button"
            tabIndex={0}
            aria-label={a.bn}
            aria-pressed={sel === a.id}
            className="cursor-pointer outline-none"
            opacity={a.active ? 1 : 0.45}
            onMouseEnter={() => setHover(a.id)}
            onMouseLeave={() => setHover(null)}
            onFocus={() => setHover(a.id)}
            onBlur={() => setHover(null)}
            onClick={() => pick(a.id)}
            onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(a.id); } }}
          >
            <polygon points={r.cell} fill={on ? "var(--map-on)" : "var(--map-cell)"} stroke={on ? ACCENT : "var(--map-edge)"} strokeWidth={on ? 22 : 8} strokeLinejoin="round" style={{ transition: "fill .2s" }} />
            <path d={r.minor} fill="none" stroke={BG} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" opacity={0.75} pointerEvents="none" />
            <path d={r.major} fill="none" stroke={BG} strokeWidth={13} strokeLinecap="round" strokeLinejoin="round" pointerEvents="none" />
          </g>
        );
      })}
      {list.map((a, i) => {
        const r = REGIONS[a.id];
        const on = hover === a.id || sel === a.id;
        return (
          <g key={a.id} transform={`translate(${r.c[0]} ${r.c[1]})`} pointerEvents="none">
            <g transform={`scale(${on ? 1.2 : 1})`} style={{ transition: "transform .2s" }}>
              <path d="M0 0C-70-90-110-130-110-190a110 110 0 0 1 220 0C110-130 70-90 0 0Z" fill={ACCENT} />
              <circle cy={-190} r={72} fill="#fff" />
              <text y={-190} textAnchor="middle" dominantBaseline="central" fontSize={92} fontWeight={800} fill={ACCENT}>{i + 1}</text>
            </g>
            <text y={70} textAnchor="middle" fontSize={118} fontWeight={800} fill="var(--map-label)" stroke="var(--map-halo)" strokeWidth={34} paintOrder="stroke">{a.bn}</text>
          </g>
        );
      })}
    </svg>
  );
}
