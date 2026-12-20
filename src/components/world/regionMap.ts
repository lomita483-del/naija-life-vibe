// Map art for the Oasis Mainland (see region.ts). The land is painted once at 5 m per pixel, a few rows at a time so the game never stalls;
// roads, causeways and town names are drawn on top every frame by drawRegionOverlay().
import { REG, REG_ROADS, REG_BRIDGES, REG_TOWNS, REG_HAMLETS, regionTerrain, regionHeight } from "./region";

/** Working name of the land beyond the bay. Change it here and it changes everywhere (map, signs, bookings). */
export const REGION_NAME = "Oasis Mainland";

const K = .2;   // pixels per metre
let img: HTMLCanvasElement | null = null, busy = false;
const waiters = new Set<() => void>();
export const mainlandMapReady = () => img !== null;
export function mainlandMap() { return img; }
export function ensureMainlandMap(onReady: () => void) {
  if (img) return;
  waiters.add(onReady);
  if (busy || typeof document === "undefined") return;
  busy = true;
  const w = Math.ceil((REG.x1 - REG.x0) * K), h = Math.ceil((REG.z1 - REG.z0) * K);
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const g = c.getContext("2d"); if (!g) { busy = false; return; }
  const id = g.createImageData(w, h), d = id.data;
  let row = 0;
  const pal = (hh: number, shade: number): [number, number, number] => {
    let r: number, gg: number, b: number;
    if (hh < 1.2) { r = 131; gg = 185; b = 111; } else if (hh < 14) { r = 118; gg = 172; b = 98; } else if (hh < 32) { r = 99; gg = 150; b = 84; }
    else if (hh < 55) { r = 150; gg = 143; b = 128; } else if (hh < 82) { r = 190; gg = 184; b = 172; } else { r = 238; gg = 240; b = 242; }
    return [Math.min(255, r * shade), Math.min(255, gg * shade), Math.min(255, b * shade)];
  };
  const step = () => {
    const t0 = performance.now();
    while (row < h && performance.now() - t0 < 12) {
      const z = REG.z0 + (row + .5) / K;
      for (let col = 0; col < w; col++) {
        const x = REG.x0 + (col + .5) / K, t = regionTerrain(x, z), k = (row * w + col) * 4;
        if (!t) { d[k + 3] = 0; continue; }
        let r: number, gg: number, b: number;
        if (t === 2) { r = 234; gg = 214; b = 161; }
        else { const hh = regionHeight(x, z), sh = 1 + Math.max(-.25, Math.min(.25, (regionHeight(x + 14, z + 14) - regionHeight(x - 14, z - 14)) * -.018)); [r, gg, b] = pal(hh, sh); }
        d[k] = r; d[k + 1] = gg; d[k + 2] = b; d[k + 3] = 255;
      }
      row++;
    }
    if (row < h) { window.setTimeout(step, 0); return; }
    g.putImageData(id, 0, 0); img = c; busy = false; waiters.forEach(f => f()); waiters.clear();
  };
  window.setTimeout(step, 80);
}

/** Roads, causeways, hamlets and names on top of the painted land. X/Z convert world metres to canvas pixels, S is pixels per metre. */
export function drawRegionOverlay(g: CanvasRenderingContext2D, X: (x: number) => number, Z: (z: number) => number, S: number, dpr: number, rot: number, heading: boolean, zoom: number) {
  const line = (pts: [number, number][], wd: number, col: string, casing?: string) => {
    for (const pass of casing ? [0, 1] : [1]) {
      g.strokeStyle = pass === 0 ? casing! : col; g.lineWidth = Math.max((pass === 0 ? 2.6 : 1.6) * dpr, (wd + (pass === 0 ? 3 : 0)) * S);
      g.beginPath(); pts.forEach(([x, z], i) => i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z))); g.stroke();
    }
  };
  for (const r of REG_ROADS) line(r, 12, "#f8f3e6", "rgba(49,55,56,.7)");
  for (const b of REG_BRIDGES) line(b.pts, 16, "#e9d9a8", "rgba(49,55,56,.8)");
  const label = (txt: string, x: number, z: number, size: number, col = "#12302a") => {
    g.font = `bold ${Math.round(size * dpr)}px system-ui,sans-serif`; g.textAlign = "center"; g.lineWidth = 3 * dpr; g.strokeStyle = "rgba(255,255,255,.9)"; g.fillStyle = col;
    if (heading) { g.save(); g.translate(X(x), Z(z)); g.rotate(-rot); g.strokeText(txt, 0, 0); g.fillText(txt, 0, 0); g.restore(); } else { g.strokeText(txt, X(x), Z(z)); g.fillText(txt, X(x), Z(z)); }
  };
  for (const t of REG_TOWNS) {
    g.fillStyle = "#b5694f"; g.strokeStyle = "#fff"; g.lineWidth = 2 * dpr; g.beginPath(); g.arc(X(t.x), Z(t.z), Math.max(5 * dpr, 150 * S), 0, 7); g.fill(); g.stroke();
    label(t.name, t.x, t.z - Math.max(9 * dpr, 150 * S) / dpr, zoom < .12 ? 12 : 10);
  }
  if (zoom > .05) for (const h of REG_HAMLETS) { g.fillStyle = "#8a6a4a"; g.beginPath(); g.arc(X(h.x), Z(h.z), Math.max(2.5 * dpr, 40 * S), 0, 7); g.fill(); }
  if (zoom < .3) label(REGION_NAME.toUpperCase(), (REG.x0 + REG.x1) / 2 + 900, REG.z0 + 900, zoom < .08 ? 20 : 14, "#1d3935");
}
