// Draws the Oasis Mainland (see region.ts): ground, causeway bridges, highways, towns, hamlets and trees. Uses the coarse 256 m chunk
// grid (COARSE) so the 7 km of land stays a few hundred meshes that are culled by distance like the rest of the city.
import { inWestbrook } from "./villageClone";
import { inEfCity } from "./cityClone";
import { box, gable, windows, strip, disc, cyl, chunkAt, hex, shade, COARSE, type RGB } from "./geo";
import { offsetPts, type Vec } from "./geom";
import {
  REG, REG_CELL, REG_GX0, REG_GZ0, REG_BRIDGES, REG_ROADS, REG_TOWNS, REG_HAMLETS, bridgeY, regionTerrain, regionHeight, cornerHeight,
  regionD, regionNoise as nz, regionPlan, farFromRoads, regionSuburbs, regionBlocked, SUB_B,
} from "./region";

const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const sm = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const ih = (i: number, j: number) => { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

const G0 = hex("#6aa04a"), G1 = hex("#78a652"), DRY = hex("#b0a75e"), FOREST = hex("#4f8a40"), ROCK = hex("#8b857a"), ROCK_HI = hex("#aaa497"), SAND = hex("#e0cc98"), WET = hex("#cbb784");
const FARM = [hex("#8fa24a"), hex("#c4b35e"), hex("#6f9a3f"), hex("#a5934e")];

function ground() {
  const nx = Math.ceil((REG.x1 + 64 - REG_GX0) / REG_CELL), nz2 = Math.ceil((REG.z1 + 64 - REG_GZ0) / REG_CELL);
  const land = (a: number, b: number) => regionTerrain(REG_GX0 + (a + .5) * REG_CELL, REG_GZ0 + (b + .5) * REG_CELL);
  return { nx, nz: nz2, land };
}

export function* buildRegion(claimed: (x: number, z: number) => boolean = () => false): Generator<number, void, void> {
  COARSE.on = true;
  try {
    // ---- ground
    const { nx, nz: nzc, land } = ground();
    for (let b = 0; b < nzc; b++) {
      if (b % 12 === 0) yield b / nzc * .45;
      for (let a = 0; a < nx; a++) {
        const v = land(a, b); if (!v) continue;
        { // cells the city, islands, estates or the village already draw are left to them
          const x0 = REG_GX0 + a * REG_CELL, z0 = REG_GZ0 + b * REG_CELL, q = REG_CELL / 2;
          let n = 0; for (const [ox, oz] of [[q, q], [1, 1], [REG_CELL - 1, 1], [1, REG_CELL - 1], [REG_CELL - 1, REG_CELL - 1]] as const) if (claimed(x0 + ox, z0 + oz)) n++;
          if (n >= 2 || claimed(x0 + q, z0 + q)) continue;
        }
        const xa = REG_GX0 + a * REG_CELL, za = REG_GZ0 + b * REG_CELL, xb = xa + REG_CELL, zb = za + REG_CELL, cx = xa + REG_CELL / 2, cz = za + REG_CELL / 2;
        const h00 = cornerHeight(a, b), h10 = cornerHeight(a + 1, b), h11 = cornerHeight(a + 1, b + 1), h01 = cornerHeight(a, b + 1), hc = (h00 + h10 + h11 + h01) / 4;
        const inl = -regionD(cx, cz);
        let col: RGB;
        if (v === 2) col = mix(SAND, WET, ih(a, b) * .6);
        else {
          col = mix(G0, G1, nz(cx * .011, cz * .013) * .5 + .5);
          col = mix(col, DRY, sm(.55, .85, nz(cx * .0017 + 3, cz * .0021) * .5 + .5));
          const f = nz(cx * .0034, cz * .0041); if (f > .2) col = mix(col, FOREST, sm(.2, .6, f));
          const farmN = nz(cx * .0026 + 11, cz * .0024 - 5) * .5 + .5;
          if (farmN > .62 && hc < 8 && inl > 150) { const idx = Math.floor(cx / 96) + Math.floor(cz / 160) * 7; col = shade(FARM[((idx % 4) + 4) % 4]!, Math.floor(cz / 16) % 2 ? .93 : 1.05); }
          if (hc > 38) col = mix(col, ROCK, sm(38, 62, hc));
          if (hc > 80) col = mix(col, ROCK_HI, sm(80, 110, hc));
        }
        const k = .94 + ih(a * 7, b * 3) * .12; col = [col[0] * k, col[1] * k, col[2] * k];
        const g = chunkAt(cx, cz);
        g.quad([xa, h00, za], [xa, h01, zb], [xb, h11, zb], [xb, h10, za], col);
        const sk = (dn: number, dm: number, p: number[], q: number[]) => { if (land(a + dn, b + dm) === 0) g.quad(p, q, [q[0]!, -1, q[2]!], [p[0]!, -1, p[2]!], hex("#b9a574")); };
        sk(0, -1, [xb, h10, za], [xa, h00, za]); sk(0, 1, [xa, h01, zb], [xb, h11, zb]); sk(-1, 0, [xa, h00, za], [xa, h01, zb]); sk(1, 0, [xb, h11, zb], [xb, h10, za]);
      }
    }
    yield .46;
    // ---- causeway bridges
    const ASPH = hex("#3a3d40"), CURB = hex("#b9b5a8"), RAIL = hex("#d8d5cc"), LINE = hex("#f1efe4"), PYL = hex("#8d8a80");
    for (const br of REG_BRIDGES) {
      const a = br.pts[0]!, c = br.pts[br.pts.length - 1]!, len = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.max(2, Math.round(len / 8));
      const ux = (c[0] - a[0]) / len, uz = (c[1] - a[1]) / len, yaw = Math.atan2(ux, uz) + Math.PI / 2;
      const P = (t: number): Vec => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t];
      const pts: Vec[] = Array.from({ length: n + 1 }, (_, i) => P(i / n));
      const yy = (o: number) => pts.map((_, i) => bridgeY(i / n * len, len) + o);
      const hw = br.w / 2;
      strip(offsetPts(pts, -hw - .6), offsetPts(pts, hw + .6), yy(-.03), yy(-.03), CURB);
      strip(offsetPts(pts, -hw), offsetPts(pts, hw), yy(.02), yy(.02), ASPH);
      strip(offsetPts(pts, -hw + .6), offsetPts(pts, -hw + .85), yy(.03), yy(.03), LINE); strip(offsetPts(pts, hw - .85), offsetPts(pts, hw - .6), yy(.03), yy(.03), LINE);
      const y3 = yy(.035);
      for (let i = 0; i < n; i += 2) { const seg = [pts[i]!, pts[i + 1]!]; strip(offsetPts(seg, -.12), offsetPts(seg, .12), [y3[i]!, y3[i + 1]!], [y3[i]!, y3[i + 1]!], LINE); }
      // the causeways now cross land: plain highway with street lamps (no underside, rails or pylons)
      for (let i = 0; i < n; i++) {
        const m = P((i + .5) / n), ym = bridgeY((i + .5) / n * len, len);
        if (i % 5 === 0) {
          void RAIL; void PYL; void yaw;
          for (const s2 of [-1, 1]) { const ox = -uz * s2 * (hw + .3), oz = ux * s2 * (hw + .3); cyl(m[0] + ox, ym, m[1] + oz, .09, .07, 6.2, 5, hex("#38403d"), false); box(m[0] + ox - ux * 0, ym + 6.1, m[1] + oz, .8, .14, .4, yaw, hex("#f3e7a8")); }
        }
      }
    }
    yield .5;
    // ---- highways and the ring road
    const ROAD = hex("#3d4043"), SHOULDER = hex("#8a8576");
    REG_ROADS.forEach((pts) => {
      const lift = (o: number) => pts.map(p => regionHeight(p[0], p[1]) + o);
      const y0 = lift(.07), y1 = lift(.1), y2 = lift(.12);
      strip(offsetPts(pts as Vec[], -7.6), offsetPts(pts as Vec[], 7.6), y0, y0, SHOULDER);
      strip(offsetPts(pts as Vec[], -6), offsetPts(pts as Vec[], 6), y1, y1, ROAD);
      strip(offsetPts(pts as Vec[], -5.3), offsetPts(pts as Vec[], -5.05), y2, y2, LINE); strip(offsetPts(pts as Vec[], 5.05), offsetPts(pts as Vec[], 5.3), y2, y2, LINE);
      for (let i = 0; i + 1 < pts.length; i += 2) { const seg = [pts[i]!, pts[i + 1]!] as Vec[]; strip(offsetPts(seg, -.13), offsetPts(seg, .13), [y2[i]!, y2[i + 1]!], [y2[i]!, y2[i + 1]!], LINE); }
    });
    yield .55;
    // ---- towns: streets, plaza, buildings
    const STREET = hex("#45484b"), WALK = hex("#bdb6a2");
    for (const t of REG_TOWNS) {
      const y = regionHeight(t.x, t.z);
      for (const ax of ["x", "z"] as const) {
        const pts: Vec[] = Array.from({ length: 22 }, (_, i) => { const u = -231 + i * 22; return ax === "x" ? [t.x + u, t.z] : [t.x, t.z + u]; });
        const lv = (o: number) => pts.map(p => regionHeight(p[0], p[1]) + o);
        strip(offsetPts(pts, -7), offsetPts(pts, 7), lv(.08), lv(.08), WALK);
        strip(offsetPts(pts, -5), offsetPts(pts, 5), lv(.1), lv(.1), STREET);
        for (let i = 0; i + 1 < pts.length; i += 2) { const seg = [pts[i]!, pts[i + 1]!]; const l = [lv(.12)[i]!, lv(.12)[i + 1]!]; strip(offsetPts(seg, -.12), offsetPts(seg, .12), l, l, LINE); }
      }
      disc(t.x, y + .1, t.z, 27, 24, WALK); disc(t.x, y + .12, t.z, 8, 16, hex("#6fa7b8")); cyl(t.x, y + .12, t.z, 2.2, 1.6, 1.6, 10, hex("#d8d5cc"));
      for (let i = 0; i < 10; i++) { const an = i / 10 * Math.PI * 2; tree(t.x + Math.cos(an) * 22, y, t.z + Math.sin(an) * 22, 1.1, i); }
    }
    // ---- suburb streets: tarmac with pavements, a centre line and a tree every so often
    for (const st of regionSuburbs().streets) {
      const pts: Vec[] = [st[0]!, st[1]!, st[2]!] as Vec[];
      const lv = (o: number) => pts.map(p => regionHeight(p[0], p[1]) + o);
      strip(offsetPts(pts, -7), offsetPts(pts, 7), lv(.08), lv(.08), WALK);
      strip(offsetPts(pts, -4.6), offsetPts(pts, 4.6), lv(.1), lv(.1), STREET);
      const l2 = lv(.12); strip(offsetPts(pts, -.12), offsetPts(pts, .12), l2, l2, LINE);
    }
    for (const b of regionSuburbs().blocks) {
      if (b.kind === "park") { for (let k = 0; k < 9; k++) { const x = b.x - 40 + (k % 3) * 40 + (ih(k, b.i * 7 + b.j) - .5) * 14, z = b.z - 40 + Math.floor(k / 3) * 40 + (ih(k + 9, b.j * 5 + b.i) - .5) * 14; tree(x, regionHeight(x, z), z, 1.2 + ih(k, b.i + b.j) * .9, k + b.i * 13 + b.j); } }
      else for (const sx of [-1, 1]) { const x = b.x + sx * 22, z = b.z + (ih(b.i, b.j + sx) - .5) * 20; tree(x, regionHeight(x, z), z, 1 + ih(b.j, b.i + sx) * .8, b.i * 7 + b.j + sx); }
    }
    yield .6;
    const PAL = [hex("#e8d8b8"), hex("#d9c3a0"), hex("#c9d4c0"), hex("#e6c9a8"), hex("#f0e6d0"), hex("#b9c8d4"), hex("#d8b8a0"), hex("#cfd8cf")];
    const ROOFS = [hex("#7a3b2a"), hex("#4a4f52"), hex("#8a4a30"), hex("#3f5a4a"), hex("#6b4a3a")];
    let n = 0;
    for (const b of regionPlan().blds) {
      if (++n % 40 === 0) yield .6 + .2 * (n / regionPlan().blds.length);
      const y = regionHeight(b.x, b.z), base = PAL[b.tint % PAL.length]!, h = b.floors * 2.6 + .4;
      if (b.kind === "house") {
        box(b.x, y, b.z, b.w, h, b.d, b.yaw, base);
        gable(b.x, y + h, b.z, b.w, b.d, 1.6, b.yaw, ROOFS[(b.tint >> 3) % ROOFS.length]!);
        if (b.floors > 0) windows(b.x, b.z, y, b.w, b.d, 1, b.yaw, "r" + b.tint, true, false);
      } else {
        box(b.x, y, b.z, b.w, h, b.d, b.yaw, base, hex("#8f8b80"));
        box(b.x, y + h, b.z, b.w + .3, .35, b.d + .3, b.yaw, hex("#a9a396"));
        windows(b.x, b.z, y, b.w, b.d, b.floors, b.yaw, "r" + b.tint, true, b.kind === "shop");
        if (b.kind === "mid") cyl(b.x, y + h + .35, b.z, .7, .7, 1.3, 8, hex("#7a8a92"));
      }
    }
    yield .8;
    // ---- hamlet extras and the scattered trees
    for (const h of REG_HAMLETS) { const y = regionHeight(h.x, h.z); disc(h.x, y + .06, h.z, 4, 10, hex("#b8703f")); tree(h.x + 8, y, h.z + 8, 1.2, 99); }
    for (let b = 0; b < nzc; b += 2) {
      if (b % 24 === 0) yield .8 + .18 * (b / nzc);
      for (let a = 0; a < nx; a += 2) {
        const cx = REG_GX0 + (a + 1) * REG_CELL, cz = REG_GZ0 + (b + 1) * REG_CELL;
        if (regionTerrain(cx, cz) !== 1) continue;
        const inl = -regionD(cx, cz); if (inl < 40) continue;
        const f = nz(cx * .0034, cz * .0041), farmN = nz(cx * .0026 + 11, cz * .0024 - 5) * .5 + .5;
        if (farmN > .62 && inl > 150 && regionHeight(cx, cz) < 8) continue;
        const cnt = f > .2 ? 2 + Math.floor(ih(a, b) * 3) : ih(a + 5, b + 9) < .35 ? 1 : 0;
        for (let k = 0; k < cnt; k++) {
          const x = cx + (ih(a + k, b * 3) - .5) * REG_CELL * 1.9, z = cz + (ih(a * 5, b + k) - .5) * REG_CELL * 1.9;
          if (regionTerrain(x, z) !== 1) continue;
          const y = regionHeight(x, z); if (y > 70) continue;
          if (inWestbrook(x, z) || inEfCity(x, z) || !farFromRoads(x, z, 14) || regionD(x, z) > -25 || regionBlocked(x, z, 6) || suburbNear(x, z)) continue;
          tree(x, y, z, .9 + ih(a * 3 + k, b) * .9, a + b * 31 + k);
        }
      }
    }
  } finally { COARSE.on = false; }
}

/** A cheap low-poly tree: a short trunk and two stacked cones. */
function tree(x: number, y: number, z: number, s: number, seed: number) {
  const g = chunkAt(x, z), v = ih(seed, 17), col = [hex("#3f7e44"), hex("#4c8a4a"), hex("#36723e"), hex("#5a9a4e")][Math.floor(v * 4) % 4]!, bark = hex("#6f5339");
  const tr = .22 * s, th = 1.5 * s;
  for (let i = 0; i < 3; i++) {
    const a0 = i / 3 * Math.PI * 2, a1 = (i + 1) / 3 * Math.PI * 2;
    g.quad([x + Math.cos(a0) * tr, y, z + Math.sin(a0) * tr], [x + Math.cos(a1) * tr, y, z + Math.sin(a1) * tr], [x + Math.cos(a1) * tr, y + th, z + Math.sin(a1) * tr], [x + Math.cos(a0) * tr, y + th, z + Math.sin(a0) * tr], bark);
  }
  const cone = (y0: number, r: number, hgt: number, c: RGB) => {
    for (let i = 0; i < 5; i++) {
      const a0 = i / 5 * Math.PI * 2 + v * 3, a1 = (i + 1) / 5 * Math.PI * 2 + v * 3;
      g.tri([x + Math.cos(a0) * r, y0, z + Math.sin(a0) * r], [x + Math.cos(a1) * r, y0, z + Math.sin(a1) * r], [x, y0 + hgt, z], shade(c, .88 + .2 * Math.cos(i * 1.3)));
    }
  };
  cone(y + th * .7, 1.9 * s, 3.2 * s, col); cone(y + th + 1.6 * s, 1.3 * s, 2.6 * s, shade(col, 1.08));
}

/** True inside a suburb block (so the scattered forest trees keep out of streets and yards). */
function suburbNear(x: number, z: number): boolean {
  const i = Math.floor(x / SUB_B), j = Math.floor(z / SUB_B);
  return regionSuburbs().blocks.some(b => b.i === i && b.j === j);
}
