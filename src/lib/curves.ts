/** Catmull-Rom smoothing for curved roads and lands (closed = loop). */
export function curvePts(p: [number, number][], closed = false, per = 6): [number, number][] {
  if (p.length < 3) return p;
  const n = p.length, g = (i: number) => closed ? p[(i + n) % n]! : p[Math.max(0, Math.min(n - 1, i))]!, out: [number, number][] = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) for (let k = 0; k < per; k++) {
    const t = k / per, a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2), t2 = t * t, t3 = t2 * t;
    const f = (j: 0 | 1) => .5 * (2 * b[j] + (-a[j] + c[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (-a[j] + 3 * b[j] - 3 * c[j] + d[j]) * t3);
    out.push([f(0), f(1)]);
  }
  if (!closed) out.push(p[n - 1]!);
  return out;
}
/** Land outline: two points = a rectangle between them, three or more = a polygon (optionally curved). */
export function landOutline(d: any): [number, number][] {
  const P: [number, number][] = d.pts ?? [];
  if (P.length === 2) { const [a, b] = P as [[number, number], [number, number]]; return [[a[0], a[1]], [b[0], a[1]], [b[0], b[1]], [a[0], b[1]]]; }
  return d.curve && P.length >= 3 ? curvePts(P, true, 8) : P;
}
