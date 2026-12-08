/**
 * Retargets the shared Universal Animation Library clips onto imported character rigs that have a different
 * skeleton (other bone names, other rest pose). Core bones (hips, spine, neck, head, clavicle) copy the world
 * rotation change from rest; limbs copy the world direction of each segment, so A-pose and T-pose rigs both look right.
 * Poses are sampled once per model + clip, then applied straight onto the bones every frame.
 */
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

export const FPS = 30;
const SKIP = /finger|thumb|index|middle|ring|pinky|palm|^f_|heel|\bik|ik[._]|pole|target|leaf|twist|corrective|jaw|eye|hair|breast/;

export type Part = "hips" | "spine" | "neck" | "head" | "clav" | "arm" | "fore" | "hand" | "thigh" | "shin" | "foot" | "toe";
export type Cls = { part: Part; side: "" | "l" | "r"; order: number };

export function classify(raw: string): Cls | null {
  const n = raw.toLowerCase();
  if (SKIP.test(n)) return null;
  let side: "" | "l" | "r" = "";
  if (/left/.test(n) || /[._ -]l$/.test(n)) side = "l";
  else if (/right/.test(n) || /[._ -]r$/.test(n)) side = "r";
  const base = n.replace(/(left|right)/g, "").replace(/[._ -][lr]$/, "").replace(/[^a-z0-9]/g, "");
  const num = Number((/(\d+)$/.exec(base) ?? [])[1] ?? 0);
  if (/^(hips|pelvis)$/.test(base)) return side ? null : { part: "hips", side: "", order: 0 };
  if (/^(spine|chest|upperchest)\d*$/.test(base)) return { part: "spine", side: "", order: base.startsWith("spine") ? num : 100 + num };
  if (/^neck\d*$/.test(base)) return { part: "neck", side: "", order: num };
  if (/^head$/.test(base)) return { part: "head", side: "", order: 0 };
  if (!side) return null;
  if (/^(clavicle|shoulder)$/.test(base)) return { part: "clav", side, order: 0 };
  if (/^(upperarm|arm)$/.test(base)) return { part: "arm", side, order: 0 };
  if (/^(lowerarm|forearm|elbow)$/.test(base)) return { part: "fore", side, order: 0 };
  if (/^hand$/.test(base)) return { part: "hand", side, order: 0 };
  if (/^(thigh|leg|upleg|upperleg)$/.test(base)) return { part: "thigh", side, order: 0 };
  if (/^(calf|shin|knee|lowerleg)$/.test(base)) return { part: "shin", side, order: 0 };
  if (/^foot$/.test(base)) return { part: "foot", side, order: 0 };
  if (/^(ball|toe|toes)$/.test(base)) return { part: "toe", side, order: 0 };
  return null;
}

const depth = (o: THREE.Object3D) => { let d = 0; for (let p = o.parent; p; p = p.parent) d++; return d; };

type Entry = { node: THREE.Object3D; cls: Cls; key: string; idx: number };
/** Keys: hips, sp0.., neck, head, clavl, arml ... Spine bones are ordered by hierarchy depth. */
function entriesOf(nodes: THREE.Object3D[]): Entry[] {
  const out: Entry[] = [];
  nodes.forEach((node, idx) => { const cls = classify(node.name); if (cls) out.push({ node, cls, key: cls.part + cls.side, idx }); });
  const spines = out.filter(e => e.cls.part === "spine").sort((a, b) => depth(a.node) - depth(b.node) || a.cls.order - b.cls.order);
  const hasHips = out.some(e => e.cls.part === "hips");
  spines.forEach((e, i) => {
    if (!hasHips && i === 0) { e.cls = { part: "hips", side: "", order: 0 }; e.key = "hips"; }
    else e.key = "sp" + (i - (hasHips ? 0 : 1));
  });
  const seen = new Map<string, Entry>();
  out.sort((a, b) => depth(a.node) - depth(b.node)).forEach(e => { if (!seen.has(e.key)) seen.set(e.key, e); });
  return [...seen.values()];
}
const CHILD: Record<string, string> = { arml: "handl", armr: "handr", thighl: "footl", thighr: "footr" };
const SEG: Record<string, string> = { arml: "forel", armr: "forer", forel: "handl", forer: "handr", thighl: "shinl", thighr: "shinr", shinl: "footl", shinr: "footr", footl: "toel", footr: "toer" };
void CHILD;
const SWING = new Set(Object.keys(SEG));

export type RetClip = { frames: number; dur: number; q: Float32Array; hp: Float32Array };
export type UalSource = { scene: THREE.Group; clips: THREE.AnimationClip[] };

let ualPromise: Promise<UalSource | null> | null = null;
export function loadUal(): Promise<UalSource | null> {
  if (!ualPromise) {
    const extra = new GLTFLoader().loadAsync("/models/characters/animations_ual2.glb").then(g => g.animations).catch(() => [] as THREE.AnimationClip[]);
    ualPromise = Promise.all([new GLTFLoader().loadAsync("/models/characters/animations_ual.glb"), extra]).then(([g, more]) => ({ scene: g.scene, clips: [...g.animations, ...more] })).catch(() => null);
  }
  return ualPromise;
}

export class RetargetRig {
  /** Skeleton bone indexes of the mapped bones, in `keys` order (parents first). */
  idx: number[] = [];
  keys: string[] = [];
  hipsSlot = -1;
  private restQ: THREE.Quaternion[] = [];
  private restW: THREE.Quaternion[] = [];
  private restWP: THREE.Vector3[] = [];
  private parentW: THREE.Quaternion[] = [];
  private parentSlot: number[] = [];
  private hipsParentInv = new THREE.Matrix4();
  private hipsRestWP = new THREE.Vector3();
  private clips = new Map<string, RetClip | null>();
  private flip = false;
  private ratio = 1;
  private src: Entry[] = [];
  private srcNodes: THREE.Object3D[] = [];
  private srcRestQ = new Map<THREE.Object3D, THREE.Quaternion>();
  private srcRestW = new Map<THREE.Object3D, THREE.Quaternion>();
  private srcRestHipsWP = new THREE.Vector3();

  constructor(bones: THREE.Object3D[], private ual: UalSource) {
    bones[0]?.updateWorldMatrix(true, true);
    let top: THREE.Object3D = bones[0]!; while (top.parent) top = top.parent; top.updateMatrixWorld(true);
    ual.scene.updateMatrixWorld(true);
    ual.scene.traverse(o => this.srcNodes.push(o));
    this.src = entriesOf(this.srcNodes);
    this.srcNodes.forEach(o => { this.srcRestQ.set(o, o.quaternion.clone()); this.srcRestW.set(o, o.getWorldQuaternion(new THREE.Quaternion())); });
    const sk = new Map(this.src.map(e => [e.key, e]));
    const hipsSrc = sk.get("hips");
    if (hipsSrc) hipsSrc.node.getWorldPosition(this.srcRestHipsWP);
    const tgt = entriesOf(bones);
    const srcSpines = this.src.filter(e => e.key.startsWith("sp")).length;
    const tgtSpines = tgt.filter(e => e.key.startsWith("sp")).length;
    const used: Entry[] = [];
    for (const e of tgt) {
      if (e.key.startsWith("sp")) { if (srcSpines > 0) used.push(e); }
      else if (sk.has(e.key)) used.push(e);
    }
    void tgtSpines;
    this.keys = used.map(e => e.key);
    this.idx = used.map(e => e.idx);
    this.hipsSlot = this.keys.indexOf("hips");
    const slotOf = new Map(used.map((e, s) => [e.node, s]));
    used.forEach(e => {
      this.restQ.push(e.node.quaternion.clone());
      this.restW.push(e.node.getWorldQuaternion(new THREE.Quaternion()));
      this.restWP.push(e.node.getWorldPosition(new THREE.Vector3()));
      this.parentW.push(e.node.parent ? e.node.parent.getWorldQuaternion(new THREE.Quaternion()) : new THREE.Quaternion());
      let p: THREE.Object3D | null = e.node.parent, s = -1; while (p && s < 0) { s = slotOf.get(p) ?? -1; p = p.parent; }
      this.parentSlot.push(s);
    });
    if (this.hipsSlot >= 0) {
      const h = used[this.hipsSlot]!.node;
      this.hipsParentInv.copy(h.parent?.matrixWorld ?? new THREE.Matrix4()).invert();
      h.getWorldPosition(this.hipsRestWP);
      this.ratio = hipsSrc && this.srcRestHipsWP.y > 1e-4 ? Math.max(.01, this.hipsRestWP.y) / this.srcRestHipsWP.y : 1;
    }
    const side = (m: Map<string, THREE.Vector3>) => (m.get("arml")?.x ?? 0) - (m.get("armr")?.x ?? 0);
    const tp = new Map<string, THREE.Vector3>(), sp = new Map<string, THREE.Vector3>();
    used.forEach((e, s) => tp.set(e.key, this.restWP[s]!));
    this.src.forEach(e => sp.set(e.key, e.node.getWorldPosition(new THREE.Vector3())));
    this.flip = Math.sign(side(tp)) !== 0 && Math.sign(side(sp)) !== 0 && Math.sign(side(tp)) !== Math.sign(side(sp));
  }

  /** Sampled pose data for a UAL clip name (without the UAL_ prefix). */
  clip(name: string): RetClip | null {
    if (this.clips.has(name)) return this.clips.get(name) ?? null;
    const c = this.ual.clips.find(x => x.name === name);
    let out: RetClip | null = null;
    try {
      out = c ? this.sample(c) : null;
      if (out && (out.q.some(v => !Number.isFinite(v)) || out.hp.some(v => !Number.isFinite(v)))) out = null;
    } catch (e) { console.warn("retarget sample failed", name, e); out = null; }
    this.clips.set(name, out);
    return out;
  }

  private sample(clip: THREE.AnimationClip): RetClip {
    const nodes = new Map(this.srcNodes.map(o => [o.name, o]));
    const tracks: { node: THREE.Object3D; it: THREE.Interpolant }[] = [];
    const posTracks = new Map<THREE.Object3D, THREE.Interpolant>();
    clip.tracks.forEach(t => {
      const dot = t.name.lastIndexOf("."); const nm = t.name.slice(0, dot), prop = t.name.slice(dot + 1);
      const node = nodes.get(nm); if (!node) return;
      if (prop === "quaternion") tracks.push({ node, it: (t as THREE.QuaternionKeyframeTrack & { createInterpolant: () => THREE.Interpolant }).createInterpolant() });
      else if (prop === "position" && classify(nm)?.part === "hips") posTracks.set(node, (t as THREE.VectorKeyframeTrack & { createInterpolant: () => THREE.Interpolant }).createInterpolant());
    });
    const frames = Math.max(2, Math.round(clip.duration * FPS));
    const nb = this.idx.length;
    const q = new Float32Array(frames * nb * 4), hp = new Float32Array(frames * 3);
    const srcByKey = new Map(this.src.map(e => [e.key, e]));
    const restPos = new Map<THREE.Object3D, THREE.Vector3>(this.srcNodes.map(o => [o, o.position.clone()]));
    const spines = this.src.filter(e => e.key.startsWith("sp")).length;
    const tgtSpines = this.keys.filter(k => k.startsWith("sp")).length;
    const d = new THREE.Quaternion(), inv = new THREE.Quaternion();
    const flipQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI), flipInv = flipQ.clone().invert();
    const v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
    const wq = new Map<string, THREE.Quaternion>(), wp = new Map<string, THREE.Vector3>();
    const tgtWorld: THREE.Quaternion[] = this.keys.map(() => new THREE.Quaternion());
    const srcFor = (key: string): Entry | undefined => {
      if (key.startsWith("sp")) {
        const i = Number(key.slice(2));
        const si = tgtSpines <= 1 ? Math.min(1, spines - 1) : Math.round(i * (spines - 1) / (tgtSpines - 1));
        return srcByKey.get("sp" + si);
      }
      return srcByKey.get(key);
    };
    for (let f = 0; f < frames; f++) {
      const t = (f / frames) * clip.duration;
      this.srcNodes.forEach(o => o.quaternion.copy(this.srcRestQ.get(o)!));
      tracks.forEach(({ node, it }) => { const r = it.evaluate(t) as unknown as ArrayLike<number>; node.quaternion.set(r[0]!, r[1]!, r[2]!, r[3]!); });
      posTracks.forEach((it, node) => { const r = it.evaluate(t) as unknown as ArrayLike<number>; node.position.set(r[0]!, r[1]!, r[2]!); });
      this.ual.scene.updateMatrixWorld(true);
      this.src.forEach(e => { wq.set(e.key, e.node.getWorldQuaternion(new THREE.Quaternion())); wp.set(e.key, e.node.getWorldPosition(new THREE.Vector3())); });
      posTracks.forEach((_, node) => node.position.copy(restPos.get(node)!));
      this.keys.forEach((key, s) => {
        const se = srcFor(key);
        const out = tgtWorld[s]!;
        if (!se) { out.copy(this.restW[s]!); return; }
        if (SWING.has(key)) {
          const childKey = SEG[key]!;
          const cs = this.keys.indexOf(childKey);
          if (cs >= 0 && wp.has(childKey)) {
            v1.copy(wp.get(childKey)!).sub(wp.get(se.key)!).normalize();
            if (this.flip) v1.applyQuaternion(flipQ);
            v2.copy(this.restWP[cs]!).sub(this.restWP[s]!).normalize();
            out.setFromUnitVectors(v2, v1).multiply(this.restW[s]!);
            return;
          }
        }
        if (key.startsWith("hand") || key.startsWith("toe")) { out.set(NaN, 0, 0, 1); return; }
        inv.copy(this.srcRestW.get(se.node)!).invert();
        d.copy(wq.get(se.key)!).multiply(inv);
        if (this.flip) d.premultiply(flipQ).multiply(flipInv);
        out.copy(d).multiply(this.restW[s]!);
      });
      const animW: THREE.Quaternion[] = [];
      this.keys.forEach((_, s) => {
        const ps = this.parentSlot[s]!;
        const mappedW = ps >= 0 ? animW[ps]! : null;
        // world rotation of the direct parent in this frame (intermediate unmapped bones stay at rest relative to the mapped ancestor)
        const parentAnim = mappedW ? mappedW.clone().multiply(this.restW[ps]!.clone().invert()).multiply(this.parentW[s]!) : this.parentW[s]!.clone();
        let w = tgtWorld[s]!;
        let local: THREE.Quaternion;
        if (Number.isNaN(w.x)) { local = this.restQ[s]!.clone(); w = parentAnim.clone().multiply(local); }
        else local = parentAnim.clone().invert().multiply(w);
        animW[s] = w;
        const o = (f * nb + s) * 4; q[o] = local.x; q[o + 1] = local.y; q[o + 2] = local.z; q[o + 3] = local.w;
      });
      if (this.hipsSlot >= 0 && srcByKey.has("hips")) {
        v1.copy(wp.get("hips")!).sub(this.srcRestHipsWP).multiplyScalar(this.ratio);
        if (this.flip) v1.applyQuaternion(flipQ);
        v2.copy(this.hipsRestWP).add(v1).applyMatrix4(this.hipsParentInv);
        hp[f * 3] = v2.x; hp[f * 3 + 1] = v2.y; hp[f * 3 + 2] = v2.z;
      }
    }
    return { frames, dur: clip.duration, q, hp };
  }
}

/** Cache of retarget rigs per model url (the data only depends on the model's rest pose). */
const rigCache = new Map<string, RetargetRig>();
export function skeletonBones(scene: THREE.Object3D): THREE.Bone[] {
  let bones: THREE.Bone[] = [];
  scene.traverseVisible(o => { const m = o as THREE.SkinnedMesh; if (!bones.length && m.isSkinnedMesh && m.skeleton) bones = m.skeleton.bones; });
  return bones;
}
export function getRetargetRig(url: string, bones: THREE.Object3D[], ual: UalSource): RetargetRig | null {
  const cached = rigCache.get(url);
  if (cached) return cached;
  if (!bones.length) return null;
  try { const r = new RetargetRig(bones, ual); if (r.idx.length < 6) return null; rigCache.set(url, r); return r; } catch (e) { console.warn("retarget failed", e); return null; }
}

/**
 * Fallback for rigs that arrive in a T-pose: lowers both arms to the sides. Returns the original local rotations so the pose
 * can be undone before a retarget rig captures the rest pose.
 */
export function armsDownPose(bones: THREE.Object3D[]): { b: THREE.Object3D; q: THREE.Quaternion }[] {
  const saved: { b: THREE.Object3D; q: THREE.Quaternion }[] = [];
  if (!bones.length) return saved;
  let top: THREE.Object3D = bones[0]!; while (top.parent) top = top.parent; top.updateMatrixWorld(true);
  const arm: Record<string, THREE.Object3D> = {}, fore: Record<string, THREE.Object3D> = {};
  for (const b of bones) { const c = classify(b.name); if (!c || !c.side) continue; if (c.part === "arm" && !arm[c.side]) arm[c.side] = b; else if (c.part === "fore" && !fore[c.side]) fore[c.side] = b; }
  for (const side of ["l", "r"]) {
    const a = arm[side], f = fore[side]; if (!a || !f) continue;
    const pa = a.getWorldPosition(new THREE.Vector3()), pf = f.getWorldPosition(new THREE.Vector3());
    const dir = pf.sub(pa); if (dir.lengthSq() < 1e-10) continue; dir.normalize();
    if (dir.y < -.6) continue;
    const target = new THREE.Vector3(Math.sign(dir.x || 1) * .16, -1, 0).normalize();
    const delta = new THREE.Quaternion().setFromUnitVectors(dir, target);
    const wq = a.getWorldQuaternion(new THREE.Quaternion());
    const pq = a.parent ? a.parent.getWorldQuaternion(new THREE.Quaternion()) : new THREE.Quaternion();
    saved.push({ b: a, q: a.quaternion.clone() });
    a.quaternion.copy(pq.invert().multiply(delta.multiply(wq)));
    top.updateMatrixWorld(true);
  }
  return saved;
}
