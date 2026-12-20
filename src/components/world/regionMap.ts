// Map art for the Oasis Mainland (see region.ts). The land is painted once at 5 m per pixel, a few rows at a time so the game never stalls;
// roads, causeways and town names are drawn on top every frame by drawRegionOverlay().
import { REG, REG_ROADS, REG_BRIDGES, REG_TOWNS, REG_HAMLETS, regionTerrain, regionHeight, regionD, regionNoise as nz, regionPlan, regionSuburbs, SUB_B } from "./region";
import { michaelTerrain } from "./michaelCityLayout";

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
  // coarse land mask (40 m cells) so the sea can be shaded shallow near every coast
  const MCELL = 40, mnx = Math.ceil((REG.x1 - REG.x0) / MCELL), mnz = Math.ceil((REG.z1 - REG.z0) / MCELL), mask = new Uint8Array(mnx * mnz);
  const CB = { x0: -640, x1: 1340, z0: -1300, z1: 560 };
  const terr = (x: number, z: number) => (x > CB.x0 && x < CB.x1 && z > CB.z0 && z < CB.z1) ? michaelTerrain(x, z) : regionTerrain(x, z);
  for (let j = 0; j < mnz; j++) for (let i = 0; i < mnx; i++) mask[j * mnx + i] = terr(REG.x0 + (i + .5) * MCELL, REG.z0 + (j + .5) * MCELL) > 0 ? 1 : 0;
  const coast = (x: number, z: number) => {
    const ci = Math.floor((x - REG.x0) / MCELL), cj = Math.floor((z - REG.z0) / MCELL);
    for (let r = 1; r <= 5; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
      if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue;
      const i = ci + di, j = cj + dj; if (i >= 0 && j >= 0 && i < mnx && j < mnz && mask[j * mnx + i]) return r;
    }
    return 9;
  };
  const step = () => {
    const t0 = performance.now();
    while (row < h && performance.now() - t0 < 12) {
      const z = REG.z0 + (row + .5) / K;
      for (let col = 0; col < w; col++) {
        const x = REG.x0 + (col + .5) / K, t = terr(x, z), k = (row * w + col) * 4;
        const nzp = (((col * 73856093) ^ (row * 19349663)) >>> 0) % 100 / 100, grain = 1 + (nzp - .5) * .12;
        let r: number, gg: number, b: number;
        if (!t) {
          const c = coast(x, z);
          if (c <= 1) { r = 150; gg = 214; b = 218; } else if (c <= 2) { r = 122; gg = 190; b = 214; } else if (c <= 4) { r = 96; gg = 164; b = 202; } else if (c <= 6) { r = 74; gg = 140; b = 188; } else { r = 56; gg = 118; b = 172; }
          d[k] = r * grain; d[k + 1] = gg * grain; d[k + 2] = b * grain; d[k + 3] = 255; continue;
        }
        if (t === 2) { r = 234; gg = 214; b = 161; }
        else {
          const rt = regionTerrain(x, z) > 0, hh = rt ? regionHeight(x, z) : 0;
          const sh = rt ? 1 + Math.max(-.3, Math.min(.3, (regionHeight(x + 14, z + 14) - regionHeight(x - 14, z - 14)) * -.022)) : 1;
          [r, gg, b] = pal(hh, sh);
          if (rt && hh < 45) {
            const f = nz(x * .0034, z * .0041), inl = -regionD(x, z), farmN = nz(x * .0026 + 11, z * .0024 - 5) * .5 + .5;
            if (farmN > .62 && hh < 8 && inl > 150) { const idx = Math.floor(x / 96) + Math.floor(z / 160) * 7, alt = Math.floor(z / 16) % 2; const F = [[196, 188, 112], [150, 180, 92], [176, 160, 100], [128, 170, 96]][((idx % 4) + 4) % 4]!; r = F[0]! * (alt ? .93 : 1.05); gg = F[1]! * (alt ? .93 : 1.05); b = F[2]! * (alt ? .93 : 1.05); }
            else if (f > .2) { const m = Math.min(1, (f - .2) / .4); r = r + (52 - r) * m; gg = gg + (104 - gg) * m; b = b + (58 - b) * m; }
          }
        }
        d[k] = r * grain; d[k + 1] = gg * grain; d[k + 2] = b * grain; d[k + 3] = 255;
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
  const sub = regionSuburbs();
  if (zoom > .04) for (const st of sub.streets) line(st, 7, "#f4efe3", "rgba(60,64,66,.5)");
  for (const bl of sub.blocks) if (bl.kind === "park") { g.fillStyle = "rgba(70,140,70,.8)"; g.fillRect(X(bl.x - SUB_B / 2 + 8), Z(bl.z - SUB_B / 2 + 8), (SUB_B - 16) * S, (SUB_B - 16) * S); }
  for (const b of regionPlan().blds) { const sz = Math.max(1.6 * dpr, Math.max(b.w, b.d) * S); g.fillStyle = b.kind === "house" ? "#c98f6a" : b.kind === "shop" ? "#b9a99a" : "#8e98a0"; g.fillRect(X(b.x) - sz / 2, Z(b.z) - sz / 2, sz, sz); }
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
