import { curvePts, landOutline } from "@/lib/curves";
type CityEdit = { id: string; kind: string; data: any };
import { pieceById } from "@/lib/bridgeCatalog";
import { playerPos } from "@/components/world/playerPos";

export type Sample = { x: number; z: number; y: number; tx: number; tz: number };
const smooth = (t: number) => { const c = Math.max(0, Math.min(1, t)); return c * c * (3 - 2 * c); };

/** Resample a path every ~step metres, with a tangent at every sample. */
export function resample(P: [number, number][], step = 2): { x: number; z: number; tx: number; tz: number; s: number }[] {
  const pts = P.filter(p => Number.isFinite(p?.[0]) && Number.isFinite(p?.[1]));
  const out: { x: number; z: number; tx: number; tz: number; s: number }[] = [];
  let s = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]!, b = pts[i]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 1e-6) continue;
    const n = Math.max(1, Math.ceil(l / step));
    for (let k = i === 1 ? 0 : 1; k <= n; k++) out.push({ x: a[0] + (b[0] - a[0]) * k / n, z: a[1] + (b[1] - a[1]) * k / n, tx: (b[0] - a[0]) / l, tz: (b[1] - a[1]) / l, s: s + l * k / n });
    s += l;
  }
  return out;
}

/** Centre line of an admin bridge: follows every point (curved when Curve was ticked), ramps up from the ground at both ends and
 * is `h` metres above the ground in the middle. h = 0 puts the whole deck flush with the ground. */
export function bridgeSamples(d: any, surfaceY: (x: number, z: number) => number): Sample[] {
  const P: [number, number][] = d.pts ?? [];
  const path = d.curve && P.length >= 3 ? curvePts(P) : P;
  const S = resample(path, 2); if (S.length < 2) return [];
  const L = S[S.length - 1]!.s || 1, yA = surfaceY(S[0]!.x, S[0]!.z), yB = surfaceY(S[S.length - 1]!.x, S[S.length - 1]!.z), h = Math.max(0, Number(d.h ?? 1.2));
  const ramp = Math.min(14, L / 2.5);
  return S.map((p, i, a) => {
    const q = a[Math.max(0, i - 1)]!, r = a[Math.min(a.length - 1, i + 1)]!, tl = Math.hypot(r.x - q.x, r.z - q.z) || 1;
    const lift = h * Math.min(smooth(p.s / ramp), smooth((L - p.s) / ramp));
    return { x: p.x, z: p.z, y: yA + (yB - yA) * (p.s / L) + lift + .08, tx: (r.x - q.x) / tl, tz: (r.z - q.z) / tl };
  });
}

/** Centre line of a placed road piece in world space (straight, or an arc for curve pieces). */
export function pieceSamples(d: any, surfaceY: (x: number, z: number) => number): { x: number; z: number; y: number; hw: number }[] {
  const p = pieceById(String(d.piece)); if (!p || !(p.part.startsWith("road_") || p.part === "full")) return [];
  const sl = Number(d.sl) || 1, sw = Number(d.sw) || 1, sh = Number(d.sh) || 1, sg = d.mir ? -1 : 1, th = Number(d.yaw) || 0, x0 = Number(d.x), z0 = Number(d.z);
  const len = (p.len ?? p.size[0]) * sl, hw = (p.w ?? p.size[2]) * sw / 2, top = (p.top ?? p.size[1]) * sh + (Number(d.e) || 0) + .02, out: { x: number; z: number; y: number; hw: number }[] = [];
  const N = p.turn && p.rc ? 10 : 2;
  for (let i = 0; i <= N; i++) {
    const t = i / N; let a = len * t, b = 0;
    if (p.turn && p.rc) { const f = p.turn * Math.PI / 180 * t; a = p.rc * sl * Math.sin(f); b = -sg * p.rc * sw * (1 - Math.cos(f)); }
    const x = x0 + a * Math.cos(th) + b * Math.sin(th), z = z0 - a * Math.sin(th) + b * Math.cos(th);
    out.push({ x, z, y: surfaceY(x, z) + top, hw });
  }
  return out;
}

type Seg = { ax: number; az: number; ay: number; bx: number; bz: number; by: number; hw: number };
type Poly = { pts: [number, number][]; y: number; bb: [number, number, number, number] };
let SEGS: Seg[] = [], POLYS: Poly[] = [];
export const SKIRT = 3;

export function rebuildSurfaces(edits: CityEdit[], surfaceY: (x: number, z: number) => number) {
  const segs: Seg[] = [], polys: Poly[] = [];
  for (const e of edits) {
    const d = e.data ?? {};
    if (e.kind === "bridge") { const S = bridgeSamples(d, surfaceY), hw = (Number(d.w) || 8) / 2; for (let i = 1; i < S.length; i++) segs.push({ ax: S[i - 1]!.x, az: S[i - 1]!.z, ay: S[i - 1]!.y, bx: S[i]!.x, bz: S[i]!.z, by: S[i]!.y, hw }); }
    else if (e.kind === "model") { const S = pieceSamples(d, surfaceY); for (let i = 1; i < S.length; i++) segs.push({ ax: S[i - 1]!.x, az: S[i - 1]!.z, ay: S[i - 1]!.y, bx: S[i]!.x, bz: S[i]!.z, by: S[i]!.y, hw: S[i]!.hw }); }
    else if (e.kind === "land") { const o = landOutline(d); if (o.length >= 3) polys.push({ pts: o, y: landY(d, o, surfaceY), bb: [Math.min(...o.map(p => p[0])), Math.min(...o.map(p => p[1])), Math.max(...o.map(p => p[0])), Math.max(...o.map(p => p[1]))] }); }
  }
  SEGS = segs; POLYS = polys;
}
export const landY = (d: any, o: [number, number][], surfaceY: (x: number, z: number) => number) => Math.max(.15, ...o.map(p => surfaceY(p[0], p[1]))) + .06 + (Number(d.dy) || 0);

function inPoly(x: number, z: number, P: [number, number][]) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i]!, b = P[j]!; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
function distEdge(x: number, z: number, P: [number, number][]) { let m = 1e9; for (let i = 0; i < P.length; i++) { const a = P[i]!, b = P[(i + 1) % P.length]!, dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1e-9, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2)); m = Math.min(m, Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t)); } return m; }

/** Heights of every admin-made walkable surface at (x,z) (decks, placed road pieces, land and its sloping edge). */
function candidates(x: number, z: number, ground: number): number[] {
  const out: number[] = [];
  for (const s of SEGS) {
    const dx = s.bx - s.ax, dz = s.bz - s.az, l2 = dx * dx + dz * dz || 1e-9, t = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / l2));
    if (Math.hypot(x - s.ax - dx * t, z - s.az - dz * t) <= s.hw) out.push(s.ay + (s.by - s.ay) * t);
  }
  for (const p of POLYS) {
    if (x < p.bb[0] - SKIRT || x > p.bb[2] + SKIRT || z < p.bb[1] - SKIRT || z > p.bb[3] + SKIRT) continue;
    if (inPoly(x, z, p.pts)) out.push(p.y);
    else { const d = distEdge(x, z, p.pts); if (d < SKIRT) out.push(p.y + (ground - p.y) * (d / SKIRT)); }
  }
  return out;
}
/** Height to stand at: the admin surface closest to where you already are (so you can walk under a raised bridge), or null. */
export function editorSurfaceAt(x: number, z: number, ground = 0, cur = playerPos.y): number | null {
  if (!SEGS.length && !POLYS.length) return null;
  const c = candidates(x, z, ground); let best: number | null = null;
  for (const y of c) if (Math.abs(y - cur) < 2.2 && (best === null || Math.abs(y - cur) < Math.abs(best - cur))) best = y;
  return best;
}
export const editorCanStand = (x: number, z: number) => editorSurfaceAt(x, z, 0) !== null;
