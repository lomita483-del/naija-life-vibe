import * as THREE from "three";
import { CLOTHING_BY_ID, type ClothingKind, type Worn } from "@/lib/clothing";

/**
 * Real clothing meshes. A garment is a shell cut out of the character's own skinned body mesh (triangles chosen by bone
 * weights and height / arm-length planes), pushed outward along the surface normal and bound to the same skeleton, so it
 * fits every body and follows every animation. Geometry is cached per body mesh + garment kind and shared by all wearers;
 * colours and patterns live in the material.
 */
export type GarmentSpec = { kind: ClothingKind; base: string; trim: string; accent: string; pattern: "solid" | "stripe" | "ankara" };

type Cat = "torso" | "pelvis" | "uarm" | "larm" | "hand" | "thigh" | "calf" | "foot" | "other";
const catOf = (n: string): Cat =>
  /^(spine_0\d|clavicle_[lr])$/.test(n) ? "torso" : n === "pelvis" ? "pelvis" : /^upperarm_[lr]$/.test(n) ? "uarm" : /^lowerarm_[lr]$/.test(n) ? "larm"
  : /^(hand_[lr]|(thumb|index|middle|ring|pinky)_\d+(_leaf)?_[lr])$/.test(n) ? "hand" : /^thigh_[lr]$/.test(n) ? "thigh" : /^calf_[lr]$/.test(n) ? "calf"
  : /^(foot_[lr]|ball_[lr]|ball_leaf_[lr])$/.test(n) ? "foot" : "other";

type Lm = { pelvisY: number; waistY: number; chestY: number; neckY: number; kneeY: number; ankleY: number; footBottom: number; shoulderX: number; elbowX: number; wristX: number; pelvisZ: number };
type Ctx = { lm: Lm; x: number; y: number; z: number; nz: number; cat: Cat };

const SLEEVE_SHORT = (lm: Lm) => lm.shoulderX + .55 * (lm.elbowX - lm.shoulderX);
const SLEEVE_LONG = (lm: Lm) => lm.wristX - .035;
const inTrunk = (c: Cat) => c === "torso" || c === "pelvis" || c === "thigh";

type Def = { thick: number; flare?: number; pick: (c: Ctx) => boolean; trim: (c: Ctx) => number };
const trimBand = (v: number, edge: number, w: number) => (Math.abs(v - edge) < w ? 1 : 0);

const shirt = (hem: (lm: Lm) => number, sleeve: ((lm: Lm) => number) | null, thick: number, extraTrim: (c: Ctx) => number = () => 0): Def => ({
  thick,
  pick: c => (inTrunk(c.cat) && c.y >= hem(c.lm)) || (sleeve !== null && (c.cat === "uarm" || (c.cat === "larm" && sleeve(c.lm) > c.lm.elbowX + .02)) && Math.abs(c.x) <= sleeve(c.lm)),
  trim: c => Math.max(trimBand(c.y, hem(c.lm), .022), sleeve && (c.cat === "uarm" || c.cat === "larm") ? (Math.abs(c.x) > sleeve(c.lm) - .03 ? 1 : 0) : 0, extraTrim(c)),
});
const legs = (hem: (lm: Lm) => number, belt: (lm: Lm) => number, thick: number, cuff = false): Def => ({
  thick,
  pick: c => ((c.cat === "pelvis" || c.cat === "thigh" || c.cat === "calf") && c.y <= belt(c.lm) && c.y >= hem(c.lm)) || (c.cat === "torso" && c.y <= belt(c.lm) && c.y >= c.lm.pelvisY - .2),
  trim: c => Math.max(c.y > belt(c.lm) - .035 ? 1 : 0, cuff ? (c.y < hem(c.lm) + .06 ? 1 : 0) : 0),
});
const skirt = (hem: (lm: Lm) => number, thick: number, flare: number): Def => ({
  thick, flare,
  pick: c => ((c.cat === "pelvis" || c.cat === "thigh" || c.cat === "calf") && c.y <= c.lm.pelvisY + .1 && c.y >= hem(c.lm)) || (c.cat === "torso" && c.y <= c.lm.pelvisY + .1 && c.y >= c.lm.pelvisY - .2),
  trim: c => Math.max(trimBand(c.y, hem(c.lm), .025), c.y > c.lm.pelvisY + .065 ? 1 : 0),
});
const zip = (c: Ctx) => (c.nz > .1 && Math.abs(c.x) < .014 ? 1 : 0);

const DEFS: Record<ClothingKind, Def> = {
  tee: shirt(lm => lm.pelvisY - .05, SLEEVE_SHORT, .008),
  polo: shirt(lm => lm.pelvisY - .05, SLEEVE_SHORT, .008, c => (c.y > c.lm.neckY - .075 ? 1 : 0)),
  tank: { thick: .008, pick: c => inTrunk(c.cat) && c.y >= c.lm.pelvisY - .05 && !(c.cat === "torso" && c.y > c.lm.chestY + .035 && Math.abs(c.x) > .105), trim: c => trimBand(c.y, c.lm.pelvisY - .05, .02) },
  long: shirt(lm => lm.pelvisY - .05, SLEEVE_LONG, .009),
  hoodie: shirt(lm => lm.pelvisY - .1, SLEEVE_LONG, .014, c => (c.nz > .1 && c.y > c.lm.chestY - .12 && c.y < c.lm.chestY - .03 && Math.abs(c.x) < .1 ? .5 : 0)),
  crop: shirt(lm => lm.waistY + .09, SLEEVE_SHORT, .008),
  jacket: shirt(lm => lm.pelvisY - .07, SLEEVE_LONG, .017, zip),
  blazer: shirt(lm => lm.pelvisY - .12, SLEEVE_LONG, .017, c => (c.nz > .1 && Math.abs(c.x) < .06 && c.y > c.lm.waistY ? 1 : 0)),
  jeans: legs(lm => lm.ankleY + .04, lm => lm.pelvisY + .1, .006),
  chinos: legs(lm => lm.ankleY + .045, lm => lm.pelvisY + .1, .006),
  joggers: legs(lm => lm.ankleY + .04, lm => lm.pelvisY + .1, .012, true),
  shorts: legs(lm => lm.kneeY + .13, lm => lm.pelvisY + .1, .007),
  skirt: skirt(lm => lm.kneeY + .17, .008, .26),
  longskirt: skirt(lm => lm.kneeY - .12, .008, .3),
  dress: {
    thick: .008, flare: .24,
    pick: c => ((c.cat === "torso" || c.cat === "pelvis" || c.cat === "thigh" || (c.cat === "calf" && c.y >= c.lm.kneeY + .04)) && c.y >= c.lm.kneeY + .04)
      && !(c.cat === "torso" && c.y > c.lm.chestY + .035 && Math.abs(c.x) > .105),
    trim: c => trimBand(c.y, c.lm.kneeY + .04, .025),
  },
  sneakers: { thick: .012, pick: c => c.cat === "foot" || (c.cat === "calf" && c.y <= c.lm.ankleY + .075), trim: c => (c.y <= c.lm.footBottom + .03 ? 1 : 0) },
  boots: { thick: .012, pick: c => c.cat === "foot" || (c.cat === "calf" && c.y <= c.lm.ankleY + .27), trim: c => (c.y <= c.lm.footBottom + .035 || c.y > c.lm.ankleY + .24 ? 1 : 0) },
  slides: { thick: .01, pick: c => c.cat === "foot" && c.y <= c.lm.footBottom + .065, trim: c => (c.y <= c.lm.footBottom + .03 ? 1 : 0) },
};

type Built = { geo: THREE.BufferGeometry; count: number };
const cache = new WeakMap<THREE.BufferGeometry, Map<string, Built | null>>();

export function getGarmentGeometry(body: THREE.SkinnedMesh, kind: ClothingKind): THREE.BufferGeometry | null {
  const src = body.geometry;
  let per = cache.get(src);
  if (!per) { per = new Map(); cache.set(src, per); }
  if (per.has(kind)) return per.get(kind)?.geo ?? null;
  let built: Built | null = null;
  try { built = build(body, kind); } catch { built = null; }
  per.set(kind, built);
  return built?.geo ?? null;
}

function build(body: THREE.SkinnedMesh, kind: ClothingKind): Built | null {
  const def = DEFS[kind];
  const geo = body.geometry, skel = body.skeleton;
  const pos = geo.getAttribute("position"), nor = geo.getAttribute("normal"), idx = geo.getAttribute("skinIndex"), wt = geo.getAttribute("skinWeight"), uv = geo.getAttribute("uv");
  if (!pos || !nor || !idx || !wt || !skel || !skel.bones.length || !geo.index) return null;
  const names = skel.bones.map(b => b.name.toLowerCase());
  const cats = names.map(catOf);
  const bind = skel.bones.map((_, i) => new THREE.Vector3().setFromMatrixPosition(skel.boneInverses[i]!.clone().invert()));
  const at = (n: string) => { const i = names.indexOf(n); return i < 0 ? null : bind[i]!; };
  const pelvis = at("pelvis"), thigh = at("thigh_l"), calf = at("calf_l"), foot = at("foot_l"), ua = at("upperarm_l"), la = at("lowerarm_l"), hand = at("hand_l"), neck = at("neck_01"), sp1 = at("spine_01"), sp3 = at("spine_03");
  if (!pelvis || !calf || !foot || !ua || !la || !hand || !neck || !sp1 || !sp3) return null;
  void thigh;
  const n = pos.count, wp = new Float32Array(n * 3), wn = new Float32Array(n * 3), catOfV: Cat[] = new Array(n);
  const M = body.bindMatrix, R = new THREE.Matrix3().setFromMatrix4(M), v = new THREE.Vector3();
  let footBottom = Infinity;
  const acc: Record<string, number> = {};
  for (let i = 0; i < n; i++) {
    v.fromBufferAttribute(pos, i).applyMatrix4(M); wp[i * 3] = v.x; wp[i * 3 + 1] = v.y; wp[i * 3 + 2] = v.z;
    v.fromBufferAttribute(nor, i).applyMatrix3(R).normalize(); wn[i * 3] = v.x; wn[i * 3 + 1] = v.y; wn[i * 3 + 2] = v.z;
    for (const k in acc) delete acc[k];
    for (let k = 0; k < 4; k++) { const w = wt.getComponent(i, k); if (w > 0) { const c = cats[idx.getComponent(i, k)] ?? "other"; acc[c] = (acc[c] ?? 0) + w; } }
    let best: Cat = "other", bw = 0;
    for (const c in acc) if (acc[c]! > bw) { bw = acc[c]!; best = c as Cat; }
    catOfV[i] = best;
    if (best === "foot" && wp[i * 3 + 1]! < footBottom) footBottom = wp[i * 3 + 1]!;
  }
  // Weld normals of coincident vertices (UV seams) so the offset shell does not crack open.
  const sums = new Map<string, [number, number, number]>();
  const key = (i: number) => `${Math.round(wp[i * 3]! * 2e4)},${Math.round(wp[i * 3 + 1]! * 2e4)},${Math.round(wp[i * 3 + 2]! * 2e4)}`;
  for (let i = 0; i < n; i++) { const k = key(i), s = sums.get(k) ?? [0, 0, 0]; s[0] += wn[i * 3]!; s[1] += wn[i * 3 + 1]!; s[2] += wn[i * 3 + 2]!; sums.set(k, s); }
  const lm: Lm = {
    pelvisY: pelvis.y, waistY: sp1.y, chestY: sp3.y, neckY: neck.y, kneeY: calf.y, ankleY: foot.y, footBottom: Number.isFinite(footBottom) ? footBottom : 0,
    shoulderX: Math.abs(ua.x), elbowX: Math.abs(la.x), wristX: Math.abs(hand.x), pelvisZ: pelvis.z,
  };
  const ok = new Uint8Array(n), trim = new Float32Array(n);
  const delta = new Float32Array(n * 3);
  const Rinv = new THREE.Matrix3().setFromMatrix4(M.clone().invert());
  const d = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const s = sums.get(key(i))!, l = Math.hypot(s[0], s[1], s[2]) || 1;
    const nx = s[0] / l, ny = s[1] / l, nz = s[2] / l;
    const ctx: Ctx = { lm, x: wp[i * 3]!, y: wp[i * 3 + 1]!, z: wp[i * 3 + 2]!, nz, cat: catOfV[i]! };
    if (!def.pick(ctx)) continue;
    ok[i] = 1; trim[i] = def.trim(ctx);
    d.set(nx * def.thick, ny * def.thick, nz * def.thick);
    if (def.flare) {
      const drop = Math.max(0, lm.pelvisY - ctx.y), rx = ctx.x, rz = ctx.z - lm.pelvisZ, rl = Math.hypot(rx, rz) || 1;
      const f = Math.min(drop, .55) * def.flare;
      d.x += (rx / rl) * f; d.z += (rz / rl) * f;
    }
    d.applyMatrix3(Rinv);
    delta[i * 3] = d.x; delta[i * 3 + 1] = d.y; delta[i * 3 + 2] = d.z;
  }
  const index = geo.index, remap = new Int32Array(n).fill(-1), tris: number[] = [];
  let m = 0;
  for (let t = 0; t < index.count; t += 3) {
    const a = index.getX(t), b = index.getX(t + 1), c = index.getX(t + 2);
    if ((ok[a] ?? 0) === 0 || (ok[b] ?? 0) === 0 || (ok[c] ?? 0) === 0) continue;
    for (const q of [a, b, c]) if ((remap[q] ?? -1) < 0) remap[q] = m++;
    tris.push(remap[a]!, remap[b]!, remap[c]!);
  }
  if (m === 0) return null;
  const P = new Float32Array(m * 3), N = new Float32Array(m * 3), U = new Float32Array(m * 2), SI = new Uint16Array(m * 4), SW = new Float32Array(m * 4), T = new Float32Array(m);
  for (let i = 0; i < n; i++) {
    const r = remap[i]!; if (r < 0) continue;
    P[r * 3] = pos.getX(i) + delta[i * 3]!; P[r * 3 + 1] = pos.getY(i) + delta[i * 3 + 1]!; P[r * 3 + 2] = pos.getZ(i) + delta[i * 3 + 2]!;
    N[r * 3] = nor.getX(i); N[r * 3 + 1] = nor.getY(i); N[r * 3 + 2] = nor.getZ(i);
    if (uv) { U[r * 2] = uv.getX(i); U[r * 2 + 1] = uv.getY(i); }
    for (let k = 0; k < 4; k++) { SI[r * 4 + k] = idx.getComponent(i, k); SW[r * 4 + k] = wt.getComponent(i, k); }
    T[r] = trim[i]!;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.BufferAttribute(N, 3)); g.setAttribute("uv", new THREE.BufferAttribute(U, 2));
  g.setAttribute("skinIndex", new THREE.BufferAttribute(SI, 4)); g.setAttribute("skinWeight", new THREE.BufferAttribute(SW, 4)); g.setAttribute("gtrim", new THREE.BufferAttribute(T, 1));
  g.setIndex(new THREE.BufferAttribute(m > 65535 ? new Uint32Array(tris) : new Uint16Array(tris), 1));
  g.computeBoundingSphere();
  return { geo: g, count: m };
}

/** Fabric material: base colour, trim colour (hems, cuffs, soles, zips) and optional stripe / ankara pattern with a fine grain. */
export function garmentMaterial(s: GarmentSpec): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({ color: new THREE.Color(s.base), roughness: s.kind === "sneakers" || s.kind === "boots" ? .7 : .9, metalness: 0 });
  const u = { uTrim: { value: new THREE.Color(s.trim) }, uAccent: { value: new THREE.Color(s.accent) }, uPat: { value: s.pattern === "ankara" ? 2 : s.pattern === "stripe" ? 1 : 0 } };
  mat.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, u);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float gtrim;\nvarying float vTrim;\nvarying vec3 vGP;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvTrim = gtrim;\nvGP = position;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vTrim;\nvarying vec3 vGP;\nuniform vec3 uTrim;\nuniform vec3 uAccent;\nuniform float uPat;")
      .replace("#include <map_fragment>", `#include <map_fragment>
vec3 gcol = diffuseColor.rgb;
if (uPat > 1.5) {
  vec3 cell = floor(vGP * 13.0);
  float h = fract(sin(dot(cell, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
  gcol = h < 0.34 ? diffuseColor.rgb : (h < 0.67 ? uTrim : uAccent);
} else if (uPat > 0.5) {
  gcol = mix(gcol, uTrim, step(0.5, fract(vGP.y * 24.0)));
}
gcol = mix(gcol, uPat > 0.5 ? uAccent : uTrim, clamp(vTrim, 0.0, 1.0));
float gr = fract(sin(dot(floor(vGP * 260.0), vec3(12.9898, 78.233, 37.719))) * 43758.5453);
diffuseColor.rgb = gcol * (0.94 + 0.06 * gr);`);
  };
  mat.customProgramCacheKey = () => "garment-v1";
  return mat;
}

const hash = (s: string) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const shade = (hex: string, k: number) => "#" + new THREE.Color(hex).lerp(new THREE.Color(k < 0 ? "#000000" : "#ffffff"), Math.abs(k)).getHexString();

/** What a character wears: owned items they chose, with sensible default garments in their shirt / pants / shoe colours. */
export function resolveGarments(worn: Worn | null | undefined, d: { shirt: string; pants: string; shoes: string; female: boolean; seed: string }): GarmentSpec[] {
  const out: GarmentSpec[] = [];
  const item = (slot: keyof Worn) => { const id = worn?.[slot]; if (!id || id === "none") return id === "none" ? null : undefined; const it = CLOTHING_BY_ID[id]; return it && it.slot === slot ? it : undefined; };
  const spec = (it: NonNullable<ReturnType<typeof item>>): GarmentSpec => ({ kind: it.kind, base: it.base, trim: it.trim, accent: it.accent, pattern: it.pattern });
  const dress = item("dress");
  if (dress) out.push(spec(dress));
  else {
    const top = item("top"), bottom = item("bottom");
    if (top) out.push(spec(top)); else if (top === undefined) out.push({ kind: "tee", base: d.shirt, trim: shade(d.shirt, -.25), accent: shade(d.shirt, .25), pattern: "solid" });
    if (bottom) out.push(spec(bottom));
    else if (bottom === undefined) {
      const h = hash(d.seed + "b") % 10;
      const kind: ClothingKind = d.female && h < 3 ? "skirt" : !d.female && h === 0 ? "shorts" : h > 6 ? "chinos" : "jeans";
      out.push({ kind, base: d.pants, trim: shade(d.pants, -.3), accent: shade(d.pants, .2), pattern: "solid" });
    }
  }
  const shoes = item("shoes");
  if (shoes) out.push(spec(shoes)); else if (shoes === undefined) out.push({ kind: "sneakers", base: d.shoes, trim: "#e8e8e4", accent: "#e8e8e4", pattern: "solid" });
  const outer = item("outer");
  if (outer) out.push(spec(outer));
  return out;
}
