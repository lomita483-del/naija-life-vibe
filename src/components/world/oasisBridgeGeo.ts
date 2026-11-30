// Decoration for the long OASIS ISLAND bridge: stone gateway pylons with gold caps, sagging cables with hangers, lamp posts,
// gold edge lines and arched piers under the deck. Pure scenery beside the deck, the road itself is drawn by michaelCityGeo.roads().
import { box, cyl, strip, wall, hex } from "./geo";
import { offsetPts, type Vec } from "./geom";

const STONE = "#d9cfba", STONE_D = "#b9ae97", GOLD = "#c9a24b", DARK = "#2c2f33", WARM = "#ffe9a8";
function at(pts: Vec[], cum: number[], s: number) {
  const L = cum[cum.length - 1]!, c = Math.max(0, Math.min(L, s)); let k = 1;
  while (k < cum.length - 1 && cum[k]! < c) k++;
  const a = pts[k - 1]!, b = pts[k]!, seg = cum[k]! - cum[k - 1]! || 1, u = (c - cum[k - 1]!) / seg;
  return { x: a[0] + (b[0] - a[0]) * u, z: a[1] + (b[1] - a[1]) * u, tx: (b[0] - a[0]) / seg, tz: (b[1] - a[1]) / seg };
}
export function oasisBridgeDecor(pts: Vec[], cum: number[], half: number, elev: number) {
  const len = cum[cum.length - 1]!, yawOf = (tx: number, tz: number) => -Math.atan2(tz, tx);
  for (const sgn of [-1, 1]) { const a = offsetPts(pts, sgn * (half - .3)), b = offsetPts(pts, sgn * (half - .6)); strip(sgn < 0 ? a : b, sgn < 0 ? b : a, elev + .04, elev + .04, hex(GOLD)); }
  for (let s = 18; s < len - 12; s += 30) {
    const p = at(pts, cum, s), nx = -p.tz, nz = p.tx, yaw = yawOf(p.tx, p.tz);
    for (const o of [-1, 1]) cyl(p.x + nx * o * (half - 1.4), -2, p.z + nz * o * (half - 1.4), 1.15, 1.0, elev + 1.2, 10, hex(STONE_D), false);
    box(p.x, elev - 1.05, p.z, 1.6, 1.0, half * 2 + .6, yaw, hex(STONE), hex("#e6dfcc"));
    box(p.x, elev - 1.12, p.z, 1.9, .14, half * 2 + .8, yaw, hex(GOLD));
  }
  const stations: number[] = []; for (let s = 70; s < len - 70; s += 110) stations.push(s);
  const H = 17, rail = elev + 1.3;
  for (const s of stations) {
    const p = at(pts, cum, s), nx = -p.tz, nz = p.tx, yaw = yawOf(p.tx, p.tz);
    for (const o of [-1, 1]) {
      const x = p.x + nx * o * (half + 1.25), z = p.z + nz * o * (half + 1.25);
      box(x, -1.6, z, 3.4, elev + 1.9, 3.4, yaw, hex(STONE_D));
      box(x, elev, z, 2.2, H, 2.2, yaw, hex(STONE), hex("#ece6d6"));
      box(x, elev + H, z, 2.9, .5, 2.9, yaw, hex(GOLD)); box(x, elev + H + .5, z, 1.2, 1.2, 1.2, yaw, hex(WARM));
      for (let g = 0; g < 3; g++) box(x, elev + 2 + g * 4.6, z, 2.4, .22, 2.4, yaw, hex(GOLD));
    }
    box(p.x, elev + H - 2.2, p.z, 1.4, 1.6, (half + 1.25) * 2, yaw, hex(STONE), hex("#e6dfcc"));
    box(p.x, elev + H - .7, p.z, 1.6, .25, (half + 1.25) * 2 + .4, yaw, hex(GOLD));
  }
  const spans = [0, ...stations, len];
  for (let i = 1; i < spans.length; i++) {
    const s0 = spans[i - 1]!, s1 = spans[i]!, span = s1 - s0; if (span < 30) continue;
    const topA = i > 1 ? H : 2.8, topB = i < spans.length - 1 ? H : 2.8;
    for (const sgn of [-1, 1]) {
      const cab: Vec[] = [], ys: number[] = [];
      for (let s = s0; s <= s1 + .01; s += 4) {
        const p = at(pts, cum, Math.min(s, s1)), u = (Math.min(s, s1) - s0) / span, ends = topA * (1 - u) + topB * u, sag = 4 * u * (1 - u) * (Math.min(topA, topB) - 3.2);
        cab.push([p.x - p.tz * sgn * (half - .15), p.z + p.tx * sgn * (half - .15)]); ys.push(elev + ends - sag);
      }
      wall(cab, ys, ys.map(y => y + .22), hex(DARK), sgn as 1 | -1);
      for (let k = 1; k < cab.length - 1; k += 2) { const q = cab[k]!, y = ys[k]!; if (y - rail > .8) cyl(q[0], rail, q[1], .05, .05, y - rail, 4, hex(GOLD), false); }
    }
  }
  for (let s = 12, k = 0; s < len - 8; s += 22, k++) {
    const p = at(pts, cum, s), o = k % 2 ? 1 : -1, x = p.x - p.tz * o * (half - .45), z = p.z + p.tx * o * (half - .45);
    cyl(x, elev, z, .09, .09, 4.4, 5, hex(DARK), false); box(x, elev + 4.4, z, .7, .22, .7, 0, hex(DARK)); box(x, elev + 4.2, z, .45, .2, .45, 0, hex(WARM)); box(x, elev + 4.62, z, .2, .2, .2, 0, hex(GOLD));
  }
}
