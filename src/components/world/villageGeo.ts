// Static geometry for Oasis City Village (see village.ts for the plan): land, dusty roads, the border checkpoint on the bridge, the village
// square, shops, family compounds, huts, market, mechanic yard, farms, the refinery and the vegetation. Built into the same chunks as the city.
import { box, cyl, disc, strip, palm, tree, hex, shade, chunkAt, flag, parkedCar, gable, windows, GSHIFT, withShift, type RGB } from "./geo";
import { offsetPts, rnd, catmull, type Vec } from "./geom";
import { marketCompound, VMARKET } from "./marketGeo";
import { WB, WB_SHIFTS, WB_SOLIDS, WB_STREETS, wbX, wbZ, wbPt } from "./villageClone";
import type { GF } from "./governmentGeo";
import type { Pt } from "./village";
import { VIL, VIL_BRIDGE, VIL_ROADS, VIL_COMPOUNDS, VIL_SHOPS, VIL_PLACES, VIL_PIER, VIL_STAGE, REFINERY_TANKS, villageD, villageTerrain, VZ, type Compound } from "./village";

/** Signs drawn as floating labels by the scene (text cannot be baked into vertex colours). */
export type VillageSign = { x: number; y: number; z: number; text: string; tone: "green" | "dark" | "blue" | "red"; big?: boolean };
/** true: bungalows, family houses, storey houses and farmhouses are the imported GLB houses instead of box buildings */
export const VILLAGE_GLB_HOUSES = true;
export const VILLAGE_SIGNS: VillageSign[] = [];
/** Signs are recorded in world coordinates, so while a clone is drawn they move with it. */
function addSign(...a: VillageSign[]) { for (const q of a) VILLAGE_SIGNS.push({ ...q, x: q.x + GSHIFT.x, y: q.y + GSHIFT.y, z: q.z + GSHIFT.z }); }

const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const rot = (yaw: number) => { const s = Math.sin(yaw), c = Math.cos(yaw); return (lx: number, lz: number): [number, number] => [lx * c + lz * s, -lx * s + lz * c]; };
const DUST = hex("#b8703f"), DUST2 = hex("#a5602f"), DUST_L = hex("#c98c55");
const Y_BR = .5;   // bridge deck height

// ---------------------------------------------------------------------------------------------------
// land
// ---------------------------------------------------------------------------------------------------
function land() {
  const step = 8, x0 = Math.floor((VIL.x0 - 24) / step) * step, z0 = Math.floor((VIL.z0 - 24) / step) * step;
  const nx = Math.ceil((VIL.x1 - VIL.x0 + 48) / step), nz = Math.ceil((VIL.z1 - VIL.z0 + 48) / step);
  const at = (a: number, b: number) => villageTerrain(x0 + (a + .5) * step, z0 + (b + .5) * step);
  const greens = [hex("#6aa04a"), hex("#5f9444"), hex("#78a652"), hex("#6d9f46")], dry = hex("#a9a35c"), sand = hex("#e0cc98"), wet = hex("#cbb784");
  for (let b = 0; b < nz; b++) for (let a = 0; a < nx; a++) {
    const v = at(a, b); if (!v) continue;
    const xa = x0 + a * step, za = z0 + b * step, xb = xa + step, zb = za + step, cx = xa + step / 2, cz = za + step / 2;
    const patch = rnd("vg" + Math.floor(cx / 18) + "," + Math.floor(cz / 18)), dryness = rnd("vd" + Math.floor(cx / 60) + "," + Math.floor(cz / 60));
    let col: RGB = v === 2 ? mix(sand, wet, rnd("vs" + a + "," + b) * .6) : mix(greens[Math.floor(patch * 4) % 4]!, dry, dryness > .72 ? (dryness - .72) * 2.2 : 0);
    const k = .95 + rnd("vk" + a + "," + b) * .1; col = [col[0] * k, col[1] * k, col[2] * k];
    const y = v === 2 ? -.02 : 0;
    chunkAt(cx, cz).quad([xa, y, za], [xa, y, zb], [xb, y, zb], [xb, y, za], col);
    const sk = (dn: number, dm: number, p: number[], q: number[]) => { if (at(a + dn, b + dm) === 0) chunkAt(p[0]!, p[2]!).quad(p, q, [q[0]!, -1, q[2]!], [p[0]!, -1, p[2]!], hex("#b9a574")); };
    sk(0, -1, [xb, y, za], [xa, y, za]); sk(0, 1, [xa, y, zb], [xb, y, zb]); sk(-1, 0, [xa, y, za], [xa, y, zb]); sk(1, 0, [xb, y, zb], [xb, y, za]);
  }
}

// ---------------------------------------------------------------------------------------------------
// roads: red-earth tracks with tyre ruts and a worn verge
// ---------------------------------------------------------------------------------------------------
function dirtRoads(roads: readonly (readonly [number, number, string, number, Pt[]])[] = VIL_ROADS, aprons = true) {
  for (const [, , kind, w, raw] of roads) {
    if (kind === "bridge") continue;
    const pts: Vec[] = catmull(raw.map(p => [p[0], p[1]] as Vec), 3);
    const y = pts.map((_, i) => .035 + Math.sin(i * .7 + raw[0]![0]) * .012);   // gently uneven surface
    strip(offsetPts(pts, -w / 2 - .9), offsetPts(pts, w / 2 + .9), y, y, mix(DUST_L, hex("#8aa050"), .35));      // worn verge fading into grass
    const y2 = y.map(v => v + .012);
    strip(offsetPts(pts, -w / 2), offsetPts(pts, w / 2), y2, y2, DUST);
    const y3 = y.map(v => v + .02);
    for (const o of [-w * .27, w * .27]) { strip(offsetPts(pts, o - .45), offsetPts(pts, o + .45), y3, y3, DUST2); strip(offsetPts(pts, o + w * .12 - .2), offsetPts(pts, o + w * .12 + .2), y3, y3, shade(DUST2, .88)); }
    strip(offsetPts(pts, -.4), offsetPts(pts, .4), y3, y3, shade(DUST_L, 1.03));       // crown of the road
  }
  // junction aprons
  if (aprons) for (const [x, z, r] of [[VIL_BRIDGE.x, (-700 + VZ), 9], [VIL_BRIDGE.x, (-780 + VZ), 10], [VIL_BRIDGE.x, (-900 + VZ), 9], [VIL_BRIDGE.x, (-1000 + VZ), 9]] as [number, number, number][]) disc(x, .05, z, r, 18, DUST);
}

// ---------------------------------------------------------------------------------------------------
// the border checkpoint in the middle of the bridge + the village gate
// ---------------------------------------------------------------------------------------------------
function checkpoint() {
  const X = VIL_BRIDGE.x, gz = VIL_BRIDGE.checkpointZ, hw = VIL_BRIDGE.w / 2, y = Y_BR;
  const CONC = hex("#d8d5cc"), DARKG = hex("#1d4d36"), STEEL = hex("#6f767c"), YEL = hex("#f2c230"), RED = hex("#c0392b"), WHITE = hex("#f4f4f0"), GLASS = hex("#7fb4c4");
  // overhead canopy over all four lanes with the entrance board
  for (const sx of [-1, 1]) { box(X + sx * (hw + 2.6), y, gz, 2.4, 9.5, 2.4, 0, CONC, shade(CONC, 1.1)); box(X + sx * (hw + 2.6), y + 9.5, gz, 3.2, .4, 3.2, 0, STEEL); }
  box(X, y + 9, gz, hw * 2 + 8.4, 1.6, 6, 0, CONC, shade(CONC, 1.12));
  box(X, y + 10.6, gz, hw * 2 + 9, .35, 6.6, 0, DARKG);
  box(X, y + 6.5, gz - 3.2, hw * 2 + 5, 2.4, .35, 0, DARKG, shade(DARKG, 1.2)); box(X, y + 6.5, gz + 3.2, hw * 2 + 5, 2.4, .35, 0, DARKG);
  addSign({ x: X, y: y + 7.7, z: gz + 3.5, text: "OASIS CITY VILLAGE", tone: "green", big: true }, { x: X, y: y + 7.7, z: gz - 3.5, text: "OASIS CITY VILLAGE", tone: "green", big: true });
  addSign({ x: X, y: y + 5.2, z: gz + 3.5, text: "BORDER CHECKPOINT · ALL VEHICLES STOP", tone: "dark" }, { x: X, y: y + 5.2, z: gz - 3.5, text: "BORDER CHECKPOINT · ALL VEHICLES STOP", tone: "dark" });
  // security booths: one in the median, one beside each outer lane
  for (const bx of [0]) {
    box(X + bx, y, gz, 2.8, 3.1, 5.4, 0, CONC, shade(CONC, .9)); box(X + bx, y + 3.1, gz, 3.5, .3, 6.2, 0, DARKG);
    box(X + bx + (bx <= 0 ? 1.42 : -1.42), y + 1.1, gz, .08, 1.4, 4.2, 0, GLASS); box(X + bx + (bx >= 0 ? -1.42 : 1.42), y + 1.1, gz, .08, 1.4, 4.2, 0, GLASS);
  }
  // inspection lanes: stop lines, barrier arms (raised, red and white), cones and bollards, lane lights
  for (const sx of [-1, 1]) for (const lane of [2.6, 5.6]) {
    const lx = X + sx * lane;
    for (const dz of [-7, 7]) { box(lx, y + .02, gz + dz, 2.5, .02, .45, 0, WHITE); }
    box(lx + sx * 1.4, y, gz + 4.6 * sx, .5, 1.1, .5, 0, RED); box(lx + sx * 1.4, y + 1.1, gz + 4.6 * sx, .12, 3.4, .12, 0, WHITE);
    for (let i = 0; i < 4; i++) box(lx + sx * 1.4, y + 1.5 + i * .85, gz + 4.6 * sx, .14, .35, .14, 0, i % 2 ? RED : WHITE);
    box(lx, y + 5.9, gz + 3.5, .5, .5, .5, 0, hex("#2b2f33")); box(lx, y + 5.95, gz + 3.5, .3, .3, .3, 0, hex("#34d399"));
  }
  for (let i = -4; i <= 4; i++) { if (i === 0) continue; for (const dz of [-9.5, 9.5]) { cyl(X + i * 1.7, y, gz + dz, .32, .08, .7, 6, hex("#f06a1a"), false); } }
  for (const dz of [-12, 12]) for (let i = -3; i <= 3; i++) box(X + i * 2.2, y + .02, gz + dz, 1.2, .02, .5, i * .5, YEL);       // yellow chevrons approaching the checkpoint
  // flags and lamps at both ends
  for (const sx of [-1, 1]) { flag(X + sx * (hw + 3.8), gz - 5.5, 11); flag(X + sx * (hw + 3.8), gz + 5.5, 11); }
  gateArch();
}
/** Gateway arch and customs office where the road enters the village. */
function gateArch(name = "OASIS CITY VILLAGE") {
  const X = VIL_BRIDGE.x, hw = VIL_BRIDGE.w / 2, CONC = hex("#d8d5cc"), DARKG = hex("#1d4d36");
  // village gateway arch where the bridge reaches the land
  const az = VIL_BRIDGE.toZ + 14, ay = 0;
  for (const sx of [-1, 1]) { box(X + sx * (hw + 3), ay, az, 2.6, 8.5, 2.6, 0, CONC, shade(CONC, 1.1)); cyl(X + sx * (hw + 3), ay + 8.5, az, 1.1, 1.1, .6, 8, hex("#c9a64b"), true); }
  box(X, ay + 8.5, az, hw * 2 + 8, 2.2, 1.6, 0, DARKG, shade(DARKG, 1.15));
  addSign({ x: X, y: ay + 9.6, z: az + .95, text: "WELCOME TO " + name, tone: "green", big: true }, { x: X, y: ay + 9.6, z: az - .95, text: "THANK YOU FOR VISITING · DRIVE SAFELY", tone: "green" });
  // customs / immigration office beside the village end of the bridge
  box(X + hw + 14, 0, az + 6, 14, 3.8, 8, 0, hex("#e8dfc7")); gable(X + hw + 14, 3.8, az + 6, 14, 8, 1.8, 0, hex("#3f7d5a"));
  windows(X + hw + 14, az + 6, 0, 14, 8, 1, 0, "customs", true, false);
  addSign({ x: X + hw + 14, y: 5.2, z: az + 10.6, text: "CUSTOMS & INSPECTION", tone: "dark" });
}

// ---------------------------------------------------------------------------------------------------
// village square (central community)
// ---------------------------------------------------------------------------------------------------
function square() {
  const { x, z, r } = VIL_PLACES.square;
  disc(x, .06, z, r, 28, hex("#c79a62")); disc(x, .075, z, r * .62, 24, hex("#d3a874"));
  // traditional meeting pavilion: ring of posts under a thatch cone
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; cyl(x + Math.cos(a) * 5, 0, z + Math.sin(a) * 5, .22, .22, 3.2, 6, hex("#6b4a2f"), false); }
  cyl(x, 3.1, z, 6.6, .25, 3.4, 14, hex("#b59a52"), true, hex("#8a7438"));
  disc(x, .09, z, 4.6, 16, hex("#9b6b3d"));
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + .3; box(x + Math.cos(a) * 3.1, 0, z + Math.sin(a) * 3.1, 2.2, .45, .5, -a + Math.PI / 2, hex("#7b5636")); }
  // benches around the square
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2 + .2, rr = 16 + (i % 2) * 3; box(x + Math.cos(a) * rr, 0, z + Math.sin(a) * rr, 2.2, .5, .6, -a + Math.PI / 2, hex("#7b5636")); box(x + Math.cos(a) * (rr + .35), .45, z + Math.sin(a) * (rr + .35), 2.2, .55, .12, -a + Math.PI / 2, hex("#7b5636")); }
  // two very large shade trees
  tree(x - 17, z - 12, 3.8, "vsq1"); tree(x + 15, z + 14, 3.4, "vsq2"); tree(x + 19, z - 18, 2.6, "vsq3");
  // vendor stalls with umbrellas
  const tones = ["#d94f3d", "#2f6fb0", "#f2c230", "#2f9e6a", "#e07b39"];
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + .15, rr = 23.5, px = x + Math.cos(a) * rr, pz = z + Math.sin(a) * rr; if (Math.abs(px - x) < 4.5 && Math.abs(pz - z) > 12) continue; box(px, 0, pz, 2.2, .9, 1.4, -a, hex("#8a6a43")); cyl(px, 1.2, pz, 1.6, .15, .9, 10, hex(tones[i % tones.length]!), true); cyl(px, 0, pz, .05, .05, 1.9, 5, hex("#555"), false); }
  box(x + 11, 0, z + 21, .25, 2.4, .25, 0, hex("#5b4630")); box(x + 11, 1.5, z + 21, 3.2, 1.6, .15, .4, hex("#e9e1c8"), hex("#5b4630"));      // noticeboard
  addSign({ x: x + 11, y: 3.4, z: z + 21, text: "VILLAGE NOTICEBOARD", tone: "dark" }, { x, y: 8.3, z, text: "CENTRAL VILLAGE SQUARE", tone: "blue" });
}

// ---------------------------------------------------------------------------------------------------
// cultural stage beside the square: raised stage, carved arch, drum circle, totem poles and festival bunting
// ---------------------------------------------------------------------------------------------------
function culturalStage() {
  const { x, z, hw, hd } = VIL_STAGE, wood = hex("#7a4e2b"), dark = hex("#4a2f1b");
  disc(x + 7, .055, z, 16, 24, hex("#d3a874"));                                                   // swept plaza in front
  box(x, 0, z, hw * 2, 1, hd * 2, 0, hex("#9b6b3d"), dark);                                        // raised stage
  box(x - hw + .4, 1, z, .5, 5, hd * 2 - .6, 0, dark);                                             // back wall (west)
  for (const dz of [-hd + .6, hd - .6]) { cyl(x + hw - .6, 1, z + dz, .28, .28, 4.4, 8, wood, false); cyl(x - hw + 1, 1, z + dz, .28, .28, 4.4, 8, wood, false); }
  box(x + hw - .6, 5.2, z, .6, .5, hd * 2, 0, hex("#2f9e6a"), dark);                              // arch beam, green
  box(x + hw - .6, 5.7, z, .6, .3, hd * 2, 0, hex("#f2c230"), dark);                               // gold trim
  for (let i = 0; i < 3; i++) box(x + hw + 1.2 + i * 1.2, 0, z, 1.2, .2 + i * .0, hd * 2, 0, hex("#b08850"));  // front steps
  // drum circle in front of the stage
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, dx = x + 11 + Math.cos(a) * 3, dz = z + Math.sin(a) * 3; cyl(dx, 0, dz, .55, .42, 1.1, 10, hex(i % 2 ? "#a2552f" : "#7a4e2b"), true, hex("#e9d9b0")); }
  // two totem poles with carved bands
  for (const dz of [-hd - 2.5, hd + 2.5]) {
    cyl(x + 3, 0, z + dz, .45, .45, 7, 8, hex("#6b4a2f"), true);
    for (let k = 0; k < 4; k++) box(x + 3, 1.2 + k * 1.5, z + dz, 1.1, .5, 1.1, k * .6, hex(["#d94f3d", "#f2c230", "#2f9e6a", "#2f6fb0"][k]!));
  }
  // bunting between the posts and the pavilion ring
  const tones = ["#d94f3d", "#2f6fb0", "#f2c230", "#2f9e6a", "#e07b39"];
  for (let i = 0; i < 14; i++) { const t = i / 13; box(x + hw - .6 + t * 14, 5.5 - Math.sin(t * Math.PI) * .9, z - hd + t * hd * 2 * .0, .5, .5, .05, 0, hex(tones[i % 5]!)); }
  addSign({ x: x + hw - .6, y: 6.8, z, text: "VILLAGE CULTURAL STAGE", tone: "green" });
}

// ---------------------------------------------------------------------------------------------------
// beach pier: timber deck over the water with posts, rails, lamps, a T-head with benches, fishing boats and a beacon
// ---------------------------------------------------------------------------------------------------
function beachPier() {
  const deck = hex("#9a7448"), plank = hex("#7d5a35"), post = hex("#4f3822"), rope = hex("#d8cba0");
  const [ax, az, bx] = VIL_PIER.segs[0]!, headZ = VIL_PIER.segs[1]![1] + 12;
  const len = bx - ax;
  box((ax + bx) / 2, .25, az, len, .25, 6, 0, deck);                                              // main deck, top at .5
  for (let u = ax + 2; u < bx; u += 4) box(u, .5, az, .12, .02, 6, 0, plank);                     // plank seams
  box(461, .25, headZ, 10, .25, 24, 0, deck);                                                      // T-head, top at .5
  for (let w = headZ - 11; w <= headZ + 11; w += 4) box(461, .5, w, 10, .02, .12, 0, plank);
  for (let u = ax; u <= bx; u += 8) for (const s of [-2.8, 2.8]) cyl(u, -1.2, az + s, .22, .22, 1.9, 6, post, false);   // pier posts
  for (const zz of [headZ - 11, headZ + 11]) for (const xx of [456.5, 465.5]) cyl(xx, -1.2, zz, .22, .22, 1.9, 6, post, false);
  // rails along both sides of the main deck, and round the head
  for (const s of [-2.9, 2.9]) { box((ax + 6 + bx) / 2, .5, az + s, len - 6, .08, .08, 0, rope); box((ax + 6 + bx) / 2, 1.05, az + s, len - 6, .08, .08, 0, post); for (let u = ax + 6; u <= bx; u += 5) cyl(u, .5, az + s, .08, .08, 1.0, 5, post, false); }
  box(466.2, .5, headZ, .08, .55, 24, 0, rope); for (let w = headZ - 11; w <= headZ + 11; w += 5.5) cyl(466.2, .5, w, .08, .08, 1.0, 5, post, false);
  // lamps and benches
  for (let u = ax + 12; u < bx; u += 16) for (const s of [-2.9, 2.9]) { cyl(u, .5, az + s, .07, .07, 3, 5, hex("#2a2a2a"), false); box(u, 3.4, az + s, .4, .3, .4, 0, hex("#ffe9a8")); }
  for (const w of [headZ - 6, headZ + 6]) box(459, .5, w, .6, .45, 2.4, 0, hex("#7b5636"));
  // beacon at the very end
  cyl(461, .5, headZ, .9, .55, 6, 8, hex("#e8e0cc"), true); cyl(461, 6.5, headZ, .7, .7, .9, 8, hex("#ffd36a"), true); cyl(461, 7.4, headZ, 1, .1, .6, 8, hex("#d94f3d"), true);
  // fishing boats tied up on both sides of the pier
  for (const [bxx, bzz, yy] of [[418, az - 7, .2], [436, az + 7.5, -.1], [470, headZ - 4, .1]] as [number, number, number][]) {
    box(bxx, -.4, bzz, 7, .9, 2.4, yy, hex("#2f6fb0")); box(bxx, .45, bzz, 6.4, .2, 1.9, yy, hex("#e9e1c8")); box(bxx - 1.6, .65, bzz, 1.6, 1.3, 1.5, yy, hex("#d94f3d")); cyl(bxx + 1.2, .6, bzz, .06, .06, 2.4, 5, hex("#555"), false);
  }
  addSign({ x: ax + 4, y: 4.2, z: az - 4, text: "VILLAGE BEACH PIER", tone: "blue" });
}

// ---------------------------------------------------------------------------------------------------
// commercial row: general store, provisions, building materials, bukka, barber, tailor, phones, drinking spot...
// ---------------------------------------------------------------------------------------------------
function shops() {
  VIL_SHOPS.forEach((s, i) => {
    const R = rot(s.yaw), wallC = hex(s.wall), roofC = hex(s.roof), h = 4.1;
    box(s.x, 0, s.z, s.w, h, s.d, s.yaw, wallC, shade(wallC, .9));
    gable(s.x, h, s.z, s.w, s.d, 1.7, s.yaw, roofC, .5);
    windows(s.x, s.z, 0, s.w, s.d, 1, s.yaw, "shop" + i, true, true);
    const [ax, az] = R(0, s.d / 2 + 1.6);   // shopfront awning + counter + stock
    box(s.x + ax, 2.5, s.z + az, s.w - 2, .12, 3.2, s.yaw, hex(["#d94f3d", "#2f6fb0", "#f2c230", "#2f9e6a"][i % 4]!));
    for (const sx of [-1, 1]) { const [px, pz] = R(sx * (s.w / 2 - 1.2), s.d / 2 + 3); cyl(s.x + px, 0, s.z + pz, .07, .07, 2.5, 5, hex("#777"), false); }
    const [cx, cz] = R(0, s.d / 2 + 1.4); box(s.x + cx, 0, s.z + cz, s.w * .6, .95, .7, s.yaw, hex("#8a6a43"));
    const [sx2, sz2] = R(0, s.d / 2 + .15); addSign({ x: s.x + sx2, y: h + .1, z: s.z + sz2, text: s.sign, tone: i % 3 === 0 ? "red" : "blue" });
    // yard behind the shop
    const [bx, bz] = R(0, -s.d / 2 - 4); box(s.x + bx, 0, s.z + bz, 2.2, 1.1, 1.8, s.yaw, hex("#7b6a55")); box(s.x + bx + 3, 0, s.z + bz, 1.6, 1.6, 1.6, 0, hex("#6e7c8a"));
  });
  const c = VIL_PLACES.commercial; addSign({ x: (c.x0 + c.x1) / 2, y: 8.2, z: c.z0 + 25, text: "COMMERCIAL ROW", tone: "blue", big: true });
}

// ---------------------------------------------------------------------------------------------------
// residential compounds: every building stands in its own fenced yard
// ---------------------------------------------------------------------------------------------------
function hut(x: number, z: number, s: number, seed: string) {
  cyl(x, 0, z, 2.3 * s, 2.3 * s, 2.5 * s, 12, hex(rnd(seed) < .5 ? "#b78a5a" : "#a67c4e"), false);
  cyl(x, 2.5 * s, z, 3.3 * s, .12 * s, 2.7 * s, 14, hex(rnd(seed + "t") < .5 ? "#b59a52" : "#a88a46"), true, hex("#8a7438"));
  box(x, 0, z + 2.28 * s, .95 * s, 1.7 * s, .08, 0, hex("#4a3322"));
}
function water(x: number, z: number) {
  for (const [dx, dz] of [[-.9, -.9], [.9, -.9], [-.9, .9], [.9, .9]] as const) cyl(x + dx, 0, z + dz, .09, .09, 3.6, 5, hex("#7b7f84"), false);
  cyl(x, 3.5, z, 1.5, 1.5, 1.6, 12, hex("#1f1f1f"), true, hex("#2d2d2d")); cyl(x, 3.5, z, 1.55, 1.55, .14, 12, hex("#2a6fb0"), true);
}
function compound(c: Compound, i: number) {
  const R = rot(c.yaw), seed = "cp" + i, P = (lx: number, lz: number): [number, number] => { const [a, b] = R(lx, lz); return [c.x + a, c.z + b]; };
  const hw = c.w / 2 + 3, hd = c.d / 2 + 2, wallH = c.kind === "mud" ? .9 : 1.5, wallC = hex(c.kind === "mud" ? "#a67c4e" : rnd(seed + "w") < .5 ? "#d9d2c0" : "#c4b9a2");
  // yard floor and boundary wall (gap at the front gate)
  const [fx, fz] = P(0, 0); box(fx, 0, fz, hw * 2, .05, hd * 2, c.yaw, hex(rnd(seed + "y") < .5 ? "#a9a05a" : "#b58b52"));
  const seg = (ax: number, az: number, bx: number, bz: number) => { const l = Math.hypot(bx - ax, bz - az); if (l < .2) return; const [mx, mz] = P((ax + bx) / 2, (az + bz) / 2); box(mx, 0, mz, Math.abs(bx - ax) > Math.abs(bz - az) ? l : .3, wallH, Math.abs(bx - ax) > Math.abs(bz - az) ? .3 : l, c.yaw, wallC, shade(wallC, 1.12)); };
  seg(-hw, -hd, hw, -hd); seg(-hw, -hd, -hw, hd); seg(hw, -hd, hw, hd); seg(-hw, hd, -2.2, hd); seg(2.2, hd, hw, hd);
  for (const sx of [-1, 1]) { const [gx, gz] = P(sx * 2.4, hd); box(gx, 0, gz, .6, 2.2, .6, c.yaw, shade(wallC, 1.15)); }
  const [dgx, dgz] = P(0, hd); box(dgx, 0, dgz, 3.6, .08, 1.2, c.yaw, hex("#8a8f94"));   // gate threshold slab / walkway start
  const [wx, wz] = P(0, hd - 6); box(wx, 0, wz, 1.4, .06, 8, c.yaw, hex("#c9bd9f"));       // walkway
  if (c.kind === "mud") {
    const [h1x, h1z] = P(-3, -2), [h2x, h2z] = P(6, 1); hut(h1x, h1z, 1.1, seed + "a"); hut(h2x, h2z, .8, seed + "b");
    const [kx, kz] = P(-7, 5); disc(kx, .07, kz, 1.2, 10, hex("#3b3330")); for (let k = 0; k < 3; k++) { const a = k * 2.1; cyl(kx + Math.cos(a) * .9, 0, kz + Math.sin(a) * .9, .25, .2, .3, 6, hex("#6b6761"), true); }
    const [px, pz] = P(8, -6); cyl(px, 0, pz, .5, .4, .9, 8, hex("#9b5a3a"), true);       // clay pot / mortar
    const [lx, lz] = P(-2, 6); box(lx, 0, lz, 2.4, .8, .8, c.yaw, hex("#6b4a2f"));           // firewood stack
    if (rnd(seed + "wt") < .5) { const [tx, tz] = P(9, 6); water(tx, tz); }
    return;
  }
  const kind = c.kind, bw = kind === "storey" ? 11 : kind === "family" ? 13 : 11, bd = kind === "family" ? 9 : 8, bh = kind === "storey" ? 6.6 : 3.7;
  const wall = hex(["#e8d7b4", "#d9c39a", "#f0e6cf", "#cfae85", "#c9d6c0", "#e6c9a8"][Math.floor(rnd(seed + "c") * 6)]!);
  const roof = hex(["#9c4a3a", "#7d3b30", "#3f7d5a", "#3b6ea5", "#a9a9a0", "#b5523b", "#6b6f73"][Math.floor(rnd(seed + "r") * 7)]!);
  const [bx, bz] = P(0, -2);
  // the family homes themselves are the imported house models (VillageHouses in MichaelExtras): only the yard is built here
  if (!VILLAGE_GLB_HOUSES) {
  box(bx, 0, bz, bw, bh, bd, c.yaw, wall, shade(wall, .9));
  box(bx, 0, bz, bw + .5, .35, bd + .5, c.yaw, shade(wall, .78));                      // foundation plinth
  gable(bx, bh, bz, bw, bd, kind === "storey" ? 1.9 : 2.3, c.yaw + Math.PI / 2 * 0, roof, .55);
  windows(bx, bz, 0, bw, bd, kind === "storey" ? 2 : 1, c.yaw, seed + "wn", true, false);
  const [vx, vz] = P(0, -2 + bd / 2 + 1.5); box(vx, 2.7, vz, bw - 1, .14, 3, c.yaw, shade(roof, 1.05));
  for (const sx of [-1, 1]) { const [px, pz] = P(sx * (bw / 2 - .6), -2 + bd / 2 + 2.7); cyl(px, 0, pz, .12, .12, 2.7, 6, hex("#e8e2d0"), false); }
  }
  if (kind === "farmhouse") {
    const [shx, shz] = P(-8, 6); box(shx, 0, shz, 6, 2.8, 4, c.yaw, hex("#8a7a64")); gable(shx, 2.8, shz, 6, 4, 1.1, c.yaw, hex("#a9a9a0"), .4);
    const [tx, tz] = P(8, 5); water(tx, tz);
  } else if (rnd(seed + "t") < .45) { const [tx, tz] = P(hw - 3, 4); water(tx, tz); }
  const [cx, cz] = P(-hw + 3, 5); if (rnd(seed + "car") < .35) parkedCar(cx, cz, c.yaw + Math.PI / 2, ["#c9c9c4", "#7a1f1f", "#2a4a6b", "#d9d37a"][Math.floor(rnd(seed + "cc") * 4)]!);
  const [ty, tz2] = P(hw - 4, -hd + 4); if (rnd(seed + "p") < .7) palm(ty, tz2, 1 + rnd(seed + "ps") * .5, seed + "pm");
  const [mx, mz] = P(-hw + 4, -hd + 4); if (rnd(seed + "m") < .6) tree(mx, mz, 1 + rnd(seed + "ms") * .6, seed + "mg");
}

// ---------------------------------------------------------------------------------------------------
// market, mechanic village, farms
// ---------------------------------------------------------------------------------------------------
/** Frame for drawing the Village Market Square compound straight into the village chunks (world = centre - local, i.e. rotated 180 degrees so the gate faces the south road). */
function marketFrame(cx: number, cz: number): GF {
  const yaw = Math.PI, at = (lx: number, lz: number): [number, number] => [cx - lx, cz - lz];
  return {
    box(lx, lz, w, h, d, col, y0 = 0, top) { const p = at(lx, lz); box(p[0], y0, p[1], w, h, d, yaw, hex(col), top ? hex(top) : undefined); },
    cyl(lx, lz, r0, r1, h, col, y0 = 0, seg = 12, cap = true) { const p = at(lx, lz); cyl(p[0], y0, p[1], r0, r1, h, seg, hex(col), cap); },
    slab(lx, lz, w, d, col, y = .02) { const p = at(lx, lz), g = chunkAt(p[0], p[1]), hw = w / 2, hd = d / 2; const P = (a: number, b: number): number[] => [p[0] - a, y, p[1] - b]; g.quad(P(-hw, -hd), P(-hw, hd), P(hw, hd), P(hw, -hd), hex(col)); },
    gable(lx, lz, w, d, rise, col, y0, over = .3) { const p = at(lx, lz); gable(p[0], y0, p[1], w, d, rise, yaw, hex(col), over); },
    tree(lx, lz, sc = 1) { const p = at(lx, lz); tree(p[0], p[1], sc, "vmt" + lx + lz); },
    palm(lx, lz, sc = 1) { const p = at(lx, lz); palm(p[0], p[1], sc, "vmp" + lx + lz); },
    car(lx, lz, turn, body, stripe) { const p = at(lx, lz); parkedCar(p[0], p[1], yaw + turn, body, stripe); },
    flag(lx, lz, h = 9) { const p = at(lx, lz); flag(p[0], p[1], h); },
  };
}
function market() {
  const m = VIL_PLACES.market, cx = (m.x0 + m.x1) / 2, cz = (m.z0 + m.z1) / 2;
  box(cx, 0, cz, m.x1 - m.x0, .02, m.z1 - m.z0, 0, hex("#c3925a"));                 // dusty ground under the whole market zone
  marketCompound(marketFrame(cx, cz), { fence: false, title: "VILLAGE MARKET SQUARE", out: VMARKET });   // same compound as the city, unfenced; signs/lamps are drawn by MarketExtras
}
function mechanic() {
  const m = VIL_PLACES.mechanic, cx = (m.x0 + m.x1) / 2, cz = (m.z0 + m.z1) / 2;
  box(cx, 0, cz, m.x1 - m.x0, .05, m.z1 - m.z0, 0, hex("#9a6a40"));
  // main workshop with three roller-door bays
  const wx = cx - 15, wz = m.z0 + 18;
  box(wx, 0, wz, 34, 5, 16, 0, hex("#b9b6ac"), hex("#8a877e")); gable(wx, 5, wz, 34, 16, 2, 0, hex("#4a6a8a"), .6);
  for (let i = -1; i <= 1; i++) box(wx + i * 10, 0, wz + 8.05, 7.5, 3.8, .12, 0, hex("#2b3a4a"));
  addSign({ x: wx, y: 6, z: wz + 8.4, text: "MECHANIC & AUTO SERVICE", tone: "dark", big: true });
  // spare parts shop, welding workshop and vulcanizer
  box(cx + 22, 0, m.z0 + 16, 14, 3.8, 10, 0, hex("#d6c9a8")); gable(cx + 22, 3.8, m.z0 + 16, 14, 10, 1.6, 0, hex("#9c4a3a"), .5); addSign({ x: cx + 22, y: 4.5, z: m.z0 + 21.2, text: "SPARE PARTS", tone: "red" });
  box(cx + 40, 0, m.z0 + 14, 12, 4, 9, 0, hex("#a9a9a0")); addSign({ x: cx + 40, y: 4.6, z: m.z0 + 18.6, text: "WELDING WORKS", tone: "dark" });
  box(cx + 40, 0, m.z1 - 10, 7, 3, 5, 0, hex("#3f7d5a")); gable(cx + 40, 3, m.z1 - 10, 7, 5, 1, 0, hex("#a9a9a0"), .4); addSign({ x: cx + 40, y: 3.7, z: m.z1 - 7.4, text: "VULCANIZER", tone: "blue" });
  for (let i = 0; i < 6; i++) { for (let k = 0; k < 4; k++) cyl(cx + 36 + (i % 3) * 1.3, k * .42, m.z1 - 3 - Math.floor(i / 3) * 1.3, .55, .55, .4, 10, hex("#1a1a1a"), true); }
  // vehicles being repaired and abandoned / repairable wrecks
  const cols = ["#c9c9c4", "#7a1f1f", "#2a4a6b", "#d9d37a", "#5a5a5a", "#8a5a2b"];
  for (let i = 0; i < 9; i++) parkedCar(m.x0 + 12 + (i % 5) * 12, m.z1 - 12 - Math.floor(i / 5) * 9, (i % 2 ? .15 : -.1) + Math.PI / 2 * (i % 3 === 0 ? 1 : 0), cols[i % cols.length]!, i % 4 === 0 ? "#f2f2f2" : undefined);
  for (let i = 0; i < 4; i++) { const x = m.x0 + 8 + i * 8, z = m.z0 + 4; box(x, .1, z, 1.9, .55, 4.2, .2 * i, hex("#8a4a2f")); box(x, .65, z, 1.7, .35, 2, .2 * i, hex("#4b3a30")); }   // rusting wrecks
  addSign({ x: cx, y: 8, z: m.z1 + 2, text: "MECHANIC VILLAGE", tone: "dark", big: true });
}
function farms(shiftOf?: (f: { x0: number; x1: number; z0: number; z1: number }) => Pt) {
  const tones = { cassava: "#4f9a45", yam: "#8a6a3a", maize: "#6fae3e", veg: "#3f9a4f" } as const;
  VIL_PLACES.farms.forEach((f, i) => { const [sdx, sdz] = shiftOf?.(f) ?? [0, 0]; withShift(sdx, sdz, () => {
    const w = f.x1 - f.x0, d = f.z1 - f.z0, cx = (f.x0 + f.x1) / 2, cz = (f.z0 + f.z1) / 2;
    box(cx, 0, cz, w, .05, d, 0, hex("#8a5a35"));                                                                      // tilled soil
    const rows = Math.floor(d / 2.6), tone = hex(tones[f.crop]);
    for (let r = 0; r < rows; r++) {
      const z = f.z0 + 1.6 + r * 2.6;
      box(cx, 0, z, w - 3, .3, 1.1, 0, hex("#7a4e2c"));                                                                // ridge
      if (f.crop === "maize") box(cx, .3, z, w - 4, 1.9, .5, 0, shade(tone, .9 + rnd("mz" + i + r) * .2), hex("#d8c46a"));
      else if (f.crop === "cassava") box(cx, .3, z, w - 4, 1.2, 1.4, 0, shade(tone, .9 + rnd("cz" + i + r) * .2));
      else if (f.crop === "veg") box(cx, .3, z, w - 4, .45, 1.2, 0, shade(tone, .85 + rnd("vz" + i + r) * .3));
      else for (let x = f.x0 + 4; x < f.x1 - 3; x += 3.2) { disc(x, .32, z, .8, 8, hex("#6b4a2a")); box(x, .3, z, .12, 1.8, .12, 0, hex("#8a6a3a")); }      // yam mounds with stakes
    }
    // irrigation channel along the long edge, post-and-wire fence round the plot
    box(cx, 0, f.z1 + .9, w, .02, .7, 0, hex("#5b8fb0"));
    for (let x = f.x0; x <= f.x1; x += 5) { box(x, 0, f.z0 - .6, .12, 1.3, .12, 0, hex("#6b5a46")); box(x, 0, f.z1 + 1.6, .12, 1.3, .12, 0, hex("#6b5a46")); }
    box(cx, .9, f.z0 - .6, w, .05, .05, 0, hex("#9aa0a6")); box(cx, .9, f.z1 + 1.6, w, .05, .05, 0, hex("#9aa0a6"));
    if (i % 2 === 0) { box(f.x0 - 9, 0, cz, 7, 2.8, 5, 0, hex("#8a7a64")); gable(f.x0 - 9, 2.8, cz, 7, 5, 1.2, 0, hex("#a9a9a0"), .4); }
  }); });
  if (!shiftOf) farmExtras();
}
function farmExtras() {
  // a tractor working the first plot, and a small barn
  const f0 = VIL_PLACES.farms[0]!; const tx = f0.x0 + 40, tz = f0.z0 - 3;
  box(tx, .5, tz, 2.2, 1.2, 3.4, .3, hex("#b3261e")); box(tx, 1.7, tz - .6, 1.6, 1.3, 1.6, .3, hex("#8c1d17")); for (const sx of [-1, 1]) { cyl(tx + sx * 1.2, .55, tz + 1.1, .55, .55, .5, 10, hex("#1a1a1a"), true); cyl(tx + sx * 1.1, .8, tz - 1, .8, .8, .6, 10, hex("#1a1a1a"), true); }
  addSign({ x: 190, y: 6, z: (-905 + VZ), text: "FARMERS' COMMUNITY", tone: "green", big: true });
}

// ---------------------------------------------------------------------------------------------------
// refinery: tanks, chimneys with a flare, towers, pipe racks, fencing, offices, tankers (kept ~190 m from the nearest homes)
// ---------------------------------------------------------------------------------------------------
function refinery() {
  const r = VIL_PLACES.refinery, cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2;
  box(cx, 0, cz, r.x1 - r.x0, .06, r.z1 - r.z0, 0, hex("#8d8a82"));
  // security fence with posts and a gate on the south side
  const fence = (ax: number, az: number, bx: number, bz: number) => { const l = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.floor(l / 5)); box((ax + bx) / 2, 0, (az + bz) / 2, Math.abs(bx - ax) > Math.abs(bz - az) ? l : .08, 2.4, Math.abs(bx - ax) > Math.abs(bz - az) ? .08 : l, 0, hex("#a9adb0")); for (let i = 0; i <= n; i++) box(ax + (bx - ax) * i / n, 0, az + (bz - az) * i / n, .18, 2.8, .18, 0, hex("#5a5f64")); box((ax + bx) / 2, 2.4, (az + bz) / 2, Math.abs(bx - ax) > Math.abs(bz - az) ? l : .05, .1, Math.abs(bx - ax) > Math.abs(bz - az) ? .05 : l, 0, hex("#3a3d40")); };
  fence(r.x0, r.z0, r.x1, r.z0); fence(r.x0, r.z0, r.x0, r.z1); fence(r.x1, r.z0, r.x1, r.z1); fence(r.x0, r.z1, cx - 10, r.z1); fence(cx + 10, r.z1, r.x1, r.z1);
  for (const sx of [-1, 1]) box(cx + sx * 10, 0, r.z1, 1.4, 5, 1.4, 0, hex("#c9c4b6")); box(cx, 5, r.z1, 22, 1.4, 1.2, 0, hex("#1d4d36")); addSign({ x: cx, y: 5.7, z: r.z1 + .7, text: "OASIS CITY REFINERY", tone: "dark", big: true });
  box(cx - 14, 0, r.z1 + 4, 8, 3, 5, 0, hex("#d9d2bd")); box(cx - 14, 3, r.z1 + 4, 9, .3, 6, 0, hex("#3f4a52"));   // guard house
  // storage tanks with roof domes, ladders and catwalks
  REFINERY_TANKS.forEach(([x, z, rad], i) => {
    const h = rad > 12 ? 13 : 10;
    cyl(x, .1, z, rad, rad, h, 22, hex(i % 3 === 0 ? "#dcdcd6" : "#cfd3d6"), true, hex("#a9adb0")); cyl(x, h + .1, z, rad * .97, rad * .3, 1.6, 22, hex("#bfc3c6"), true);
    box(x + rad * .8, .1, z, .7, h, .3, 0, hex("#444"));
    cyl(x, 0, z, rad + 1.2, rad + 1.2, .5, 22, hex("#6f6a63"), true);                                                                    // bund wall ring
  });
  // process towers, chimneys and the flare stack
  const stack = (x: number, z: number, hgt: number, rad: number, flare = false) => {
    cyl(x, 0, z, rad, rad * .75, hgt, 10, hex("#c9ccd0"), false);
    for (let b = 0; b < 4; b++) cyl(x, hgt * (.62 + b * .1), z, rad * .85, rad * .83, hgt * .05, 10, hex("#c0392b"), false);
    if (flare) { cyl(x, hgt, z, rad * .8, rad * .1, 3.5, 8, hex("#f28a1a"), true); cyl(x, hgt + 2.5, z, rad * .35, .05, 5, 7, hex("#ffd24a"), true); }
  };
  const sx0 = r.x0 + 25, sz0 = r.z0 + 28;
  stack(sx0, sz0, 38, 1.4); stack(sx0 + 9, sz0, 34, 1.2); stack(sx0 + 18, sz0 + 3, 44, 1.5); stack(sx0 + 27, sz0 + 6, 52, 1.0, true);
  for (let i = 0; i < 4; i++) { const x = sx0 + 38 + i * 11, z = sz0 + 26; cyl(x, 0, z, 2.6, 2.4, 24 + (i % 2) * 6, 12, hex("#b5b9bd"), true, hex("#8f9499")); for (let p = 1; p <= 3; p++) box(x, p * 7, z, 7.4, .3, 7.4, 0, hex("#c8a43a")); }
  // pipe racks joining the units, and horizontal pipelines
  for (const z of [sz0 + 16, sz0 + 62, sz0 + 80]) { box(cx, 5, z, r.x1 - r.x0 - 40, .5, .5, 0, hex("#7a7f84")); box(cx, 6.1, z, r.x1 - r.x0 - 40, .4, .4, 0, hex("#c0392b")); for (let x = r.x0 + 25; x < r.x1 - 20; x += 14) box(x, 0, z, .5, 5.5, .5, 0, hex("#5a5f64")); }
  // offices, workers' building, loading gantry and tanker trucks
  box(cx - 30, 0, r.z1 - 24, 26, 6.5, 18, 0, hex("#e4ddc8")); gable(cx - 30, 6.5, r.z1 - 24, 26, 18, 1.6, 0, hex("#6b6f73"), .5); windows(cx - 30, r.z1 - 24, 0, 26, 18, 2, 0, "refoff", true, false);
  addSign({ x: cx - 30, y: 8.8, z: r.z1 - 14.5, text: "REFINERY OFFICES", tone: "blue" });
  box(cx + 22, 6, r.z1 - 30, 14, .4, 7, 0, hex("#c8a43a")); for (const dx of [-6, 6]) for (const dz of [-3, 3]) box(cx + 22 + dx, 0, r.z1 - 30 + dz, .35, 6, .35, 0, hex("#5a5f64"));
  for (let i = 0; i < 3; i++) { const x = cx + 14 + i * 8, z = r.z1 - 30; box(x, .5, z, 2.6, .6, 9, 0, hex("#3a3d40")); cyl(x, 1.9, z, 1.25, 1.25, 7, 12, hex(i === 1 ? "#d94f3d" : "#e8e8e2"), true); box(x, 1.2, z - 5.3, 2.4, 2.4, 2.2, 0, hex("#2f6fb0")); }
  // buffer: gravel apron and a hazard sign
  addSign({ x: cx, y: 9, z: r.z1 + 14, text: "INDUSTRIAL ZONE · AUTHORISED ACCESS ONLY", tone: "red" });
}

// ---------------------------------------------------------------------------------------------------
// vegetation: dense, varied and kept off roads, yards, farms and the industrial area
// ---------------------------------------------------------------------------------------------------
function bush(x: number, z: number, s: number, seed: string) {
  const g = chunkAt(x, z), base = hex(rnd(seed) < .5 ? "#4f8a3f" : "#5a9444"), top = shade(base, 1.18), n = 6;
  for (let i = 0; i < n; i++) { const a0 = i / n * Math.PI * 2, a1 = (i + 1) / n * Math.PI * 2, r = 1.3 * s; g.tri([x + Math.cos(a0) * r, 0, z + Math.sin(a0) * r], [x + Math.cos(a1) * r, 0, z + Math.sin(a1) * r], [x, 1.2 * s, z], shade(base, .8 + .25 * Math.cos(a0))); g.tri([x + Math.cos(a1) * r * .7, .5 * s, z + Math.sin(a1) * r * .7], [x + Math.cos(a0) * r * .7, .5 * s, z + Math.sin(a0) * r * .7], [x, 1.5 * s, z], top); }
}
function banana(x: number, z: number, s: number, seed: string) {
  cyl(x, 0, z, .14 * s, .1 * s, 2.3 * s, 5, hex("#7a9a4a"), false); const g = chunkAt(x, z);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + rnd(seed) * 2, ex = x + Math.cos(a) * 2.2 * s, ez = z + Math.sin(a) * 2.2 * s, px = -Math.sin(a) * .35 * s, pz = Math.cos(a) * .35 * s; const col = hex("#4fa04a"); g.tri([x, 2.3 * s, z], [ex + px, 1.2 * s, ez + pz], [ex - px, 1.2 * s, ez - pz], col); g.tri([x, 2.3 * s, z], [ex - px, 1.2 * s, ez - pz], [ex + px, 1.2 * s, ez + pz], shade(col, .8)); }
}
function distToRoads(x: number, z: number) {
  let m = 1e9;
  for (const [, , , w, pts] of VIL_ROADS) for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]!, b = pts[i]!, dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1e-9, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2));
    m = Math.min(m, Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) - w / 2);
  }
  return m;
}
function waterTower(x: number, z: number) { for (const [dx, dz] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]] as const) cyl(x + dx, 0, z + dz, .12, .12, 8, 5, hex("#7b7f84"), false); cyl(x, 8, z, 2.6, 2.6, 3, 14, hex("#cfd3d6"), true, hex("#8f9499")); box(x, 4, z, 3.4, .1, .1, .78, hex("#7b7f84")); box(x, 4, z, 3.4, .1, .1, -.78, hex("#7b7f84"));  }
function drawPlant(jx: number, jz: number, v: number, s: number, seed: string) {
  if (v < .22) palm(jx, jz, s * 1.1, seed); else if (v < .38) palm(jx, jz, s * .8, seed + "o"); else if (v < .66) tree(jx, jz, s * 1.2, seed); else if (v < .78) banana(jx, jz, s, seed); else bush(jx, jz, s, seed);
  if (v > .85) bush(jx + 3, jz + 2, s * .8, seed + "b");
}
function vegetation(plant: (x: number, z: number, v: number, s: number, seed: string) => void = drawPlant, scatterOnly = false) {
  const P = VIL_PLACES, rects = [...P.farms.map(f => ({ ...f, m: 8 })), { ...P.refinery, m: 26 }, { ...P.market, m: 6 }, { ...P.mechanic, m: 8 }, { ...P.commercial, m: 10 }];
  let n = 0;
  for (let x = VIL.x0 + 8; x < VIL.x1 - 8; x += 11) for (let z = VIL.z0 + 8; z < VIL.z1 - 8; z += 11) {
    n++; const jx = x + (rnd("vx" + n) - .5) * 9, jz = z + (rnd("vz" + n) - .5) * 9;
    if (villageD(jx, jz) > -9 || distToRoads(jx, jz) < 4.5) continue;
    if (Math.hypot(jx - P.square.x, jz - P.square.z) < P.square.r + 2) continue;
    if (rects.some(q => jx > q.x0 - q.m && jx < q.x1 + q.m && jz > q.z0 - q.m && jz < q.z1 + q.m)) continue;
    if (Math.abs(jx - VIL_BRIDGE.x) < 14 && jz > VIL_BRIDGE.toZ - 30) continue;
    if (VIL_COMPOUNDS.some(c => Math.abs(jx - c.x) < c.w / 2 + 5 && Math.abs(jz - c.z) < c.d / 2 + 4)) continue;
    if (VIL_SHOPS.some(s => Math.abs(jx - s.x) < s.w / 2 + 3 && Math.abs(jz - s.z) < 14)) continue;
    const reserved = P.reserved.some(q => jx > q.x0 && jx < q.x1 && jz > q.z0 && jz < q.z1), v = rnd("vv" + n), cluster = rnd("vc" + Math.floor(jx / 60) + "," + Math.floor(jz / 60));
    const keep = reserved ? .75 : .45 + cluster * .35;
    if (rnd("vk" + n) > keep) continue;
    const s = .85 + rnd("vs" + n) * .8, seed = "vt" + n;
    plant(jx, jz, v, s, seed);
  }
  if (scatterOnly) return;
  // hedge of bushes along the road verges for the lush look
  let k = 0;
  for (const [, , , w, pts] of VIL_ROADS) for (let i = 1; i < pts.length; i++) { const a = pts[i - 1]!, b = pts[i]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let s = 4; s < l; s += 9) { k++; if (rnd("hv" + k) < .5) continue; const t = s / l, nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, side = rnd("hs" + k) < .5 ? 1 : -1, off = w / 2 + 2.2 + rnd("ho" + k) * 2, x = a[0] + (b[0] - a[0]) * t + nx * off * side, z = a[1] + (b[1] - a[1]) * t + nz * off * side; if (villageD(x, z) > -6 || VIL_COMPOUNDS.some(c => Math.abs(x - c.x) < c.w / 2 + 3 && Math.abs(z - c.z) < c.d / 2 + 3)) continue; bush(x, z, .7 + rnd("hb" + k) * .5, "hb" + k); } }
  // water towers, a telecom mast and roadside utility poles
  const tower = waterTower;
  tower(96, (-748 + VZ)); tower(-120, (-905 + VZ)); tower(300, (-820 + VZ));
  const mx = 20, mz = (-1180 + VZ); for (let i = 0; i < 10; i++) cyl(mx, i * 5, mz, 1.2 - i * .09, 1.2 - i * .09 - .09, 5, 4, hex(i % 2 ? "#c0392b" : "#f4f4f0"), false); box(mx, 50, mz, 3, .4, .4, 0, hex("#c0392b")); cyl(mx, 50, mz, .06, .06, 4, 5, hex("#c0392b"), false);
  for (const [, , kind, , pts] of VIL_ROADS) { if (kind === "bridge") continue; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1]!, b = pts[i]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let s = 14; s < l - 6; s += 40) { const t = s / l, nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, x = a[0] + (b[0] - a[0]) * t + nx * 5.4, z = a[1] + (b[1] - a[1]) * t + nz * 5.4; if (villageD(x, z) > -8) continue; cyl(x, 0, z, .12, .09, 7.4, 6, hex("#6b5a46"), false); box(x, 6.7, z, 1.9, .1, .1, Math.atan2(b[0] - a[0], b[1] - a[1]), hex("#4d4034")); } } }
}

/** Reserved plots get a signboard so players can find the land that is kept for future development. */
function reservedSigns() { VIL_PLACES.reserved.forEach(q => { const x = (q.x0 + q.x1) / 2, z = q.z1 - 4; box(x, 0, z, .2, 2.6, .2, 0, hex("#5b4630")); addSign({ x, y: 3, z, text: q.name.toUpperCase(), tone: "dark" }); }); }

export function buildVillage() {
  VILLAGE_SIGNS.length = 0;
  land(); dirtRoads(); checkpoint(); square(); culturalStage(); beachPier(); shops(); market(); mechanic(); farms(); refinery();
  VIL_COMPOUNDS.forEach(compound); reservedSigns(); vegetation();
  addSign({ x: 40, y: 7, z: (-1050 + VZ), text: "OUTSKIRTS · SMALL FARMS & BUSHLAND", tone: "green" }, { x: -120, y: 7, z: (-745 + VZ), text: "TRADITIONAL COMMUNITY", tone: "green" }, { x: 240, y: 7, z: (-815 + VZ), text: "RESIDENTIAL COMMUNITY", tone: "green" });
  void Y_BR;
  buildWestbrook();
}

// ---------------------------------------------------------------------------------------------------
// WESTBROOK VILLAGE: the same village re-built on the west mainland (see villageClone.ts). Every unit is drawn by the very same code as the
// original, rigidly moved to its stretched position, so buildings, yards, stalls and signs are identical.
// ---------------------------------------------------------------------------------------------------
const CLONE_Y = .06;   // the mainland is levelled to 0.04 here
export function buildWestbrook() {
  const at = (sh: Pt, fn: () => void) => withShift(sh[0], sh[1], fn, CLONE_Y);
  const W = WB_SHIFTS;
  withShift(0, 0, () => dirtRoads(WB_STREETS, false), CLONE_Y);
  at(W.gate, () => gateArch("WESTBROOK VILLAGE"));
  at(W.square, square); at(W.stage, culturalStage); at(W.shops, shops); at(W.market, market); at(W.mech, mechanic); at(W.refinery, refinery);
  withShift(0, 0, () => farms(W.field), CLONE_Y);
  at(W.field(VIL_PLACES.farms[0]!), farmExtras);
  VIL_COMPOUNDS.forEach((c, i) => at(W.compound(c), () => compound(c, i)));
  // trees, palms, bananas and bushes: every tree of the village becomes four, scattered round its stretched position (same density per street)
  const rects = [...VIL_PLACES.farms.map(f => ({ ...f, m: 8, sh: W.field(f) })), { ...VIL_PLACES.refinery, m: 26, sh: W.refinery }, { ...VIL_PLACES.market, m: 6, sh: W.market }, { ...VIL_PLACES.mechanic, m: 8, sh: W.mech }, { ...VIL_PLACES.commercial, m: 10, sh: W.shops }];
  const segs: [number, number, number, number, number][] = [];
  for (const [, , , w, pts] of WB_STREETS) for (let i = 1; i < pts.length; i++) segs.push([pts[i - 1]![0], pts[i - 1]![1], pts[i]![0], pts[i]![1], w / 2 + 5]);
  const nearRoad = (x: number, z: number) => {
    if (Math.abs(x - WB.tx) < 16 && z < WB.tz + 20) return true;      // the main street (ring road)
    for (const [ax, az, bx, bz, r] of segs) { const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1e-9, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)); if (Math.hypot(x - ax - dx * t, z - az - dz * t) < r) return true; }
    return false;
  };
  const blocked = (x: number, z: number) => WB_SOLIDS.some(([cx, cz, hw, hd]) => Math.abs(x - cx) < hw + 4 && Math.abs(z - cz) < hd + 4) || rects.some(q => x > q.x0 + q.sh[0] - q.m && x < q.x1 + q.sh[0] + q.m && z > q.z0 + q.sh[1] - q.m && z < q.z1 + q.sh[1] + q.m) || nearRoad(x, z);
  withShift(0, 0, () => vegetation((jx, jz, v, sc, seed) => {
    for (let k = 0; k < 4; k++) {
      const a = rnd(seed + "wa" + k) * Math.PI * 2, r = Math.sqrt(rnd(seed + "wr" + k)) * WB.S * 5.5, x = wbX(jx) + Math.cos(a) * r, z = wbZ(jz) + Math.sin(a) * r;
      if (!blocked(x, z)) drawPlant(x, z, v, sc * (.9 + rnd(seed + "ws" + k) * .25), seed + "w" + k);
    }
  }, true), CLONE_Y);
  // water towers beside the main street
  for (const [x, z] of [[96, (-748 + VZ)], [-120, (-905 + VZ)], [300, (-820 + VZ)]] as Pt[]) { const p = wbPt([x, z]); if (!blocked(p[0], p[1])) withShift(0, 0, () => waterTower(p[0], p[1]), CLONE_Y); }
}
