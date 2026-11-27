// Pure helpers for the admin road tools. Points are [x, z] in world metres.
export type P = [number, number];
const d = (a: P, b: P) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Round-the-corners smoothing (Chaikin), endpoints stay put. */
export function smoothPts(p: P[], rounds = 1): P[] {
  let q = p;
  for (let r = 0; r < rounds; r++) {
    if (q.length < 3) return q;
    const o: P[] = [q[0]!];
    for (let i = 0; i < q.length - 1; i++) {
      const a = q[i]!, b = q[i + 1]!;
      o.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]);
    }
    o.push(q[q.length - 1]!); q = o;
  }
  return q;
}
/** Pull every pin onto the straight line between the first and last pin. `amount` 1 = fully straight. */
export function straightenPts(p: P[], amount = 1): P[] {
  if (p.length < 3) return p;
  const a = p[0]!, b = p[p.length - 1]!, L = d(a, b) || 1;
  return p.map((q, i) => {
    if (i === 0 || i === p.length - 1) return q;
    const t = Math.max(0, Math.min(1, ((q[0] - a[0]) * (b[0] - a[0]) + (q[1] - a[1]) * (b[1] - a[1])) / (L * L)));
    const x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t;
    return [q[0] + (x - q[0]) * amount, q[1] + (z - q[1]) * amount] as P;
  });
}
/** Make each segment run along the nearest 45° direction (walks from the first pin, keeping segment lengths). */
export function alignAngles(p: P[], step = Math.PI / 4): P[] {
  if (p.length < 2) return p;
  const o: P[] = [p[0]!];
  for (let i = 1; i < p.length; i++) {
    const a = p[i - 1]!, b = p[i]!, L = d(a, b), ang = Math.round(Math.atan2(b[1] - a[1], b[0] - a[0]) / step) * step, pr = o[i - 1]!;
    o.push([pr[0] + Math.cos(ang) * L, pr[1] + Math.sin(ang) * L]);
  }
  return o;
}
/** Re-space the pins evenly along the same path. */
export function resamplePts(p: P[], spacing: number): P[] {
  if (p.length < 2) return p;
  const cum = [0]; for (let i = 1; i < p.length; i++) cum.push(cum[i - 1]! + d(p[i - 1]!, p[i]!));
  const len = cum[cum.length - 1]!, n = Math.max(1, Math.round(len / Math.max(2, spacing))), o: P[] = [];
  let k = 1;
  for (let i = 0; i <= n; i++) {
    const s = (len * i) / n; while (k < p.length - 1 && cum[k]! < s) k++;
    const a = p[k - 1]!, b = p[k]!, seg = cum[k]! - cum[k - 1]! || 1, u = Math.max(0, Math.min(1, (s - cum[k - 1]!) / seg));
    o.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]);
  }
  return o;
}
/** Drop pins that barely change the shape (Ramer–Douglas–Peucker). */
export function simplifyPts(p: P[], tol = 1.2): P[] {
  if (p.length < 3) return p;
  const a = p[0]!, b = p[p.length - 1]!, L = d(a, b) || 1;
  let m = 0, mi = 0;
  for (let i = 1; i < p.length - 1; i++) { const q = p[i]!, h = Math.abs((b[0] - a[0]) * (a[1] - q[1]) - (a[0] - q[0]) * (b[1] - a[1])) / L; if (h > m) { m = h; mi = i; } }
  if (m <= tol) return [a, b];
  return [...simplifyPts(p.slice(0, mi + 1), tol).slice(0, -1), ...simplifyPts(p.slice(mi), tol)];
}
/** Round every pin to a grid. */
export const snapGrid = (p: P[], g: number): P[] => p.map(q => [Math.round(q[0] / g) * g, Math.round(q[1] / g) * g] as P);
/** Shift every pin sideways (positive = right of the direction of travel). */
export function shiftSideways(p: P[], m: number): P[] {
  return p.map((q, i) => {
    const a = p[Math.max(0, i - 1)]!, b = p[Math.min(p.length - 1, i + 1)]!, l = d(a, b) || 1, tx = (b[0] - a[0]) / l, tz = (b[1] - a[1]) / l;
    return [q[0] - tz * m, q[1] + tx * m] as P;
  });
}
/** Split a road at pin i into two roads that share that pin. */
export const splitAt = (p: P[], i: number): [P[], P[]] => [p.slice(0, i + 1), p.slice(i)];
/** Nearest pin / point on a polyline to (x,z): returns distance and the index of the closest segment. */
export function nearestOnLine(p: ArrayLike<readonly number[]>, x: number, z: number) {
  let best = { d: 1e9, seg: 0 };
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i]!, b = p[i + 1]!, dx = b[0]! - a[0]!, dz = b[1]! - a[1]!, L = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - a[0]!) * dx + (z - a[1]!) * dz) / L)), h = Math.hypot(x - (a[0]! + dx * t), z - (a[1]! + dz * t));
    if (h < best.d) best = { d: h, seg: i };
  }
  return best;
}
