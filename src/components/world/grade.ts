// Colour grading for the merged world geometry (vertex colours).
// 1. The palette is authored in sRGB but vertex colours are read as linear, which washed everything out - convert properly.
// 2. Deepen the cartoon greens, add ground mottling and fake ambient occlusion on walls so shapes read without shadow maps.
const s2l = (v: number) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
const fract = (v: number) => v - Math.floor(v);
const h2 = (x: number, y: number) => fract(Math.sin(x * 127.1 + y * 311.7) * 43758.5453);
const vnoise = (x: number, y: number) => {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return (h2(xi, yi) * (1 - u) + h2(xi + 1, yi) * u) * (1 - v) + (h2(xi, yi + 1) * (1 - u) + h2(xi + 1, yi + 1) * u) * v;
};
const fbm = (x: number, y: number) => vnoise(x, y) * 0.55 + vnoise(x * 2.1, y * 2.1) * 0.3 + vnoise(x * 4.3, y * 4.3) * 0.15;
const smooth01 = (v: number) => { const t = Math.max(0, Math.min(1, v)); return t * t * (3 - 2 * t); };

export function gradeColors(pos: ArrayLike<number>, nor: ArrayLike<number>, col: ArrayLike<number>): Float32Array {
  const n = Math.floor(col.length / 3), out = new Float32Array(col.length);
  for (let i = 0; i < n; i++) {
    const p = i * 3;
    const x = pos[p]!, y = pos[p + 1]!, z = pos[p + 2]!, ny = nor[p + 1]!;
    let r = col[p]!, g = col[p + 1]!, b = col[p + 2]!;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    const isGreen = g > r * 1.08 && g > b * 1.2;
    const isGrey = mx - mn < 0.07;
    if (ny > 0.8) {
      if (isGreen) {
        // natural, slightly olive grass with large patches and fine speckle
        const patch = fbm(x * 0.045, z * 0.045), fine = vnoise(x * 1.1, z * 1.1);
        const m = 0.72 + patch * 0.5 + (fine - 0.5) * 0.16;
        r = r * 0.86 * m * 1.02; g = g * 0.88 * m; b = b * 0.7 * m;
      } else if (isGrey && mx < 0.4) {
        // asphalt: darker, with worn patches
        const w = fbm(x * 0.2, z * 0.2) + (vnoise(x * 2.4, z * 2.4) - 0.5) * 0.2;
        const m = 0.8 + w * 0.34; r *= m; g *= m; b *= m * 1.02;
      } else if (isGrey) {
        // pavement / concrete: warm, stained
        const w = fbm(x * 0.3 + 9, z * 0.3 + 4), m = 0.86 + w * 0.22;
        r *= m * 1.02; g *= m; b *= m * 0.95;
      } else {
        const m = 0.9 + fbm(x * 0.25, z * 0.25) * 0.2; r *= m; g *= m; b *= m;
      }
    } else if (ny < 0.5) {
      // walls: grounded at the base, soft grime, calmer pastels
      const ao = 0.7 + 0.3 * smooth01(y / 4.5);
      const grime = 0.94 + vnoise(x * 0.5 + z * 0.5, y * 0.7) * 0.1;
      const roofEdge = 1 - 0.0; // reserved
      const m = ao * grime * roofEdge;
      const lum = r * 0.3 + g * 0.59 + b * 0.11;
      const sat = 0.88; // pull pastel/neon blocks toward realistic paint
      r = (lum + (r - lum) * sat) * m; g = (lum + (g - lum) * sat) * m; b = (lum + (b - lum) * sat) * m;
    } else {
      const m = 0.94 + vnoise(x * 0.4, z * 0.4) * 0.1; r *= m; g *= m; b *= m;
    }
    out[p] = s2l(Math.min(1, r)); out[p + 1] = s2l(Math.min(1, g)); out[p + 2] = s2l(Math.min(1, b));
  }
  return out;
}
