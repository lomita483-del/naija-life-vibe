/**
 * Top-down map image of Michael City, painted from the SAME baked triangles the 3D scene draws:
 * every roof, road, pavement, lawn, tree crown, beach and island is exactly where it is in the game.
 * Only upward-facing triangles are used; the highest one at each pixel wins (a roof hides what is under it),
 * and a short drop shadow gives buildings and trees some depth. Pure maths: no DOM, so it can be tested and sliced.
 */
export type TopDownChunk = { pos: Float32Array; nor: Float32Array; col: Float32Array };
export type TopDownImage = { w: number; h: number; data: Uint8ClampedArray };

export function createTopDown(x0: number, z0: number, x1: number, z1: number, k: number) {
  const w = Math.ceil((x1 - x0) * k), h = Math.ceil((z1 - z0) * k);
  const data = new Uint8ClampedArray(w * h * 4), hb = new Float32Array(w * h).fill(-1e9);
  // open water behind everything
  for (let i = 0; i < w * h; i++) { data[i * 4] = 150; data[i * 4 + 1] = 200; data[i * 4 + 2] = 228; data[i * 4 + 3] = 255; }
  const put = (px: number, pz: number, y: number, r: number, g: number, b: number) => {
    if (px < 0 || pz < 0 || px >= w || pz >= h) return;
    const i = pz * w + px; if (y < hb[i]!) return;
    hb[i] = y; data[i * 4] = r; data[i * 4 + 1] = g; data[i * 4 + 2] = b;
  };
  /** Rasterise one chunk of triangles. */
  function addChunk(c: TopDownChunk) {
    const n = c.pos.length / 9;
    for (let t = 0; t < n; t++) {
      const o = t * 9;
      if (c.nor[o + 1]! < .35) continue;                              // walls and undersides never show from above
      const ax = (c.pos[o]! - x0) * k, az = (c.pos[o + 2]! - z0) * k, bx = (c.pos[o + 3]! - x0) * k, bz = (c.pos[o + 5]! - z0) * k, cx = (c.pos[o + 6]! - x0) * k, cz = (c.pos[o + 8]! - z0) * k;
      const y = (c.pos[o + 1]! + c.pos[o + 4]! + c.pos[o + 7]!) / 3;
      const lit = .9 + .1 * c.nor[o + 1]!;
      const r = Math.min(255, c.col[o]! * 255 * lit), g = Math.min(255, c.col[o + 1]! * 255 * lit), b = Math.min(255, c.col[o + 2]! * 255 * lit);
      const minX = Math.max(0, Math.floor(Math.min(ax, bx, cx))), maxX = Math.min(w - 1, Math.ceil(Math.max(ax, bx, cx)));
      const minZ = Math.max(0, Math.floor(Math.min(az, bz, cz))), maxZ = Math.min(h - 1, Math.ceil(Math.max(az, bz, cz)));
      if (minX > maxX || minZ > maxZ) continue;
      const den = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
      if (maxX - minX < 1 && maxZ - minZ < 1 || Math.abs(den) < 1e-6) { put(Math.round((ax + bx + cx) / 3), Math.round((az + bz + cz) / 3), y, r, g, b); continue; }
      for (let pz = minZ; pz <= maxZ; pz++) for (let px = minX; px <= maxX; px++) {
        const sx = px + .5, sz = pz + .5;
        const l1 = ((bz - cz) * (sx - cx) + (cx - bx) * (sz - cz)) / den, l2 = ((cz - az) * (sx - cx) + (ax - cx) * (sz - cz)) / den, l3 = 1 - l1 - l2;
        if (l1 < -.02 || l2 < -.02 || l3 < -.02) continue;
        put(px, pz, y, r, g, b);
      }
    }
  }
  /** Soft drop shadows (light from the north-west) and a darker rim on tall roofs, then return the image. */
  function finish(): TopDownImage {
    const sh = Math.max(1, Math.round(1.6 * k));
    const out = new Uint8ClampedArray(data);
    for (let pz = 0; pz < h; pz++) for (let px = 0; px < w; px++) {
      const i = pz * w + px, y = hb[i]!;
      if (y > 2.2) {
        const qx = px + sh, qz = pz + sh;
        if (qx < w && qz < h) { const j = qz * w + qx; if (hb[j]! < y - 1.5 && hb[j]! > -1e8) { out[j * 4] = out[j * 4]! * .72; out[j * 4 + 1] = out[j * 4 + 1]! * .72; out[j * 4 + 2] = out[j * 4 + 2]! * .74; } }
        const ex = px - 1, ez = pz - 1;   // outline where the roof meets lower ground
        if (ex >= 0 && ez >= 0 && hb[ez * w + ex]! < y - 2.2) { out[i * 4] = out[i * 4]! * .8; out[i * 4 + 1] = out[i * 4 + 1]! * .8; out[i * 4 + 2] = out[i * 4 + 2]! * .8; }
      }
    }
    return { w, h, data: out };
  }
  return { w, h, addChunk, finish };
}
