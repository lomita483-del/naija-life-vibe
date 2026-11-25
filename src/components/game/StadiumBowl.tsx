import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Inst, type It } from "@/components/world/ChristmasExtras";
import { getStadiumMatch, matchClock } from "@/lib/stadiumMatch";
import { isLiteGraphics } from "@/lib/graphics";

/** Pitch, track and stands dimensions (metres). Pitch is 44 x 28, scaled from a full-size 105 x 68 layout. */
export const BOWL = { PX: 22, PZ: 14, INX: 24, INZ: 16, INR: 6, LANES: 4, LANE_W: 1.1, FIRST: 3.4, ROW: .9, RISE: .5, ROWS: 8, GAP: 2 };
const TRACK_OX = BOWL.INX + BOWL.LANES * BOWL.LANE_W, TRACK_OZ = BOWL.INZ + BOWL.LANES * BOWL.LANE_W, TRACK_R = BOWL.INR + BOWL.LANES * BOWL.LANE_W;

function rrShape(hx: number, hz: number, R: number, p: THREE.Path | THREE.Shape = new THREE.Shape()) {
  p.moveTo(-hx + R, -hz); p.lineTo(hx - R, -hz); p.absarc(hx - R, -hz + R, R, -Math.PI / 2, 0, false);
  p.lineTo(hx, hz - R); p.absarc(hx - R, hz - R, R, 0, Math.PI / 2, false);
  p.lineTo(-hx + R, hz); p.absarc(-hx + R, hz - R, R, Math.PI / 2, Math.PI, false);
  p.lineTo(-hx, -hz + R); p.absarc(-hx + R, -hz + R, R, Math.PI, Math.PI * 1.5, false);
  return p;
}
function ringGeo(ohx: number, ohz: number, oR: number, ihx: number, ihz: number, iR: number) {
  const s = rrShape(ohx, ohz, oR) as THREE.Shape; s.holes.push(rrShape(ihx, ihz, iR, new THREE.Path()) as THREE.Path); return s;
}
/** Points around a rounded rectangle every ~step metres, with the inward unit normal, and the perimeter fraction. */
function perimeter(hx: number, hz: number, R: number, step: number) {
  const out: { x: number; z: number; nx: number; nz: number; u: number }[] = [];
  const pieces: { len: number; at: (t: number) => [number, number, number, number] }[] = [
    { len: 2 * (hz - R), at: t => [hx, -(hz - R) + 2 * (hz - R) * t, -1, 0] },
    { len: R * Math.PI / 2, at: t => { const a = t * Math.PI / 2; return [hx - R + Math.cos(a) * R, hz - R + Math.sin(a) * R, -Math.cos(a), -Math.sin(a)]; } },
    { len: 2 * (hx - R), at: t => [hx - R - 2 * (hx - R) * t, hz, 0, -1] },
    { len: R * Math.PI / 2, at: t => { const a = Math.PI / 2 + t * Math.PI / 2; return [-(hx - R) + Math.cos(a) * R, hz - R + Math.sin(a) * R, -Math.cos(a), -Math.sin(a)]; } },
    { len: 2 * (hz - R), at: t => [-hx, hz - R - 2 * (hz - R) * t, 1, 0] },
    { len: R * Math.PI / 2, at: t => { const a = Math.PI + t * Math.PI / 2; return [-(hx - R) + Math.cos(a) * R, -(hz - R) + Math.sin(a) * R, -Math.cos(a), -Math.sin(a)]; } },
    { len: 2 * (hx - R), at: t => [-(hx - R) + 2 * (hx - R) * t, -hz, 0, 1] },
    { len: R * Math.PI / 2, at: t => { const a = Math.PI * 1.5 + t * Math.PI / 2; return [hx - R + Math.cos(a) * R, -(hz - R) + Math.sin(a) * R, -Math.cos(a), -Math.sin(a)]; } },
  ];
  const total = pieces.reduce((s, p) => s + p.len, 0); let acc = 0;
  for (const p of pieces) { const n = Math.max(1, Math.round(p.len / step)); for (let i = 0; i < n; i++) { const [x, z, nx, nz] = p.at((i + .5) / n); out.push({ x, z, nx, nz, u: (acc + p.len * (i + .5) / n) / total }); } acc += p.len; }
  return { pts: out, spacing: total / out.length };
}

function pitchTexture() {
  const PPM = 36, W = BOWL.PX * 2 * PPM, H = BOWL.PZ * 2 * PPM, c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d")!, n = 11;
  for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? "#2f8a3e" : "#379446"; g.fillRect(i * W / n, 0, W / n + 1, H); }
  g.strokeStyle = "#f4f6f0"; g.fillStyle = "#f4f6f0"; g.lineWidth = Math.round(PPM * .12);
  const L = BOWL.PX * 2, Wd = BOWL.PZ * 2, X = (m: number) => (m + BOWL.PX) * PPM, Z = (m: number) => (m + BOWL.PZ) * PPM;
  g.strokeRect(g.lineWidth / 2, g.lineWidth / 2, W - g.lineWidth, H - g.lineWidth);
  g.beginPath(); g.moveTo(W / 2, 0); g.lineTo(W / 2, H); g.stroke();
  const rr = 3.8 * PPM; g.beginPath(); g.arc(W / 2, H / 2, rr, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.arc(W / 2, H / 2, PPM * .22, 0, Math.PI * 2); g.fill();
  const pbD = 16.5 / 105 * L, pbW = 40.3 / 68 * Wd, gaD = 5.5 / 105 * L, gaW = 18.32 / 68 * Wd, spot = 11 / 105 * L;
  for (const s of [-1, 1]) {
    const x0 = s < 0 ? -BOWL.PX : BOWL.PX;
    g.strokeRect(s < 0 ? X(x0) : X(x0 - pbD), Z(-pbW / 2), pbD * PPM, pbW * PPM);
    g.strokeRect(s < 0 ? X(x0) : X(x0 - gaD), Z(-gaW / 2), gaD * PPM, gaW * PPM);
    const sx = s < 0 ? x0 + spot : x0 - spot; g.beginPath(); g.arc(X(sx), Z(0), PPM * .2, 0, Math.PI * 2); g.fill(); g.beginPath(); g.arc(X(sx), Z(0), 3.8 * PPM, s < 0 ? -.93 : Math.PI - .93, s < 0 ? .93 : Math.PI + .93); g.stroke();
  }
  for (const [cx, cz, a] of [[-BOWL.PX, -BOWL.PZ, 0], [BOWL.PX, -BOWL.PZ, Math.PI / 2], [BOWL.PX, BOWL.PZ, Math.PI], [-BOWL.PX, BOWL.PZ, Math.PI * 1.5]] as [number, number, number][]) { g.beginPath(); g.arc(X(cx), Z(cz), PPM * .9, a, a + Math.PI / 2); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; t.colorSpace = THREE.SRGBColorSpace; return t;
}

function Scoreboard({ x, z, ry }: { x: number; z: number; ry: number }) {
  const { cv, tex } = useMemo(() => { const cv = document.createElement("canvas"); cv.width = 1024; cv.height = 384; const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; return { cv, tex }; }, []);
  const last = useRef("");
  useEffect(() => () => tex.dispose(), [tex]);
  useFrame(() => {
    const m = getStadiumMatch(), clock = matchClock(m), key = [m.home, m.away, m.homeScore, m.awayScore, m.status, clock, m.tournament].join("|");
    if (key === last.current) return; last.current = key;
    const g = cv.getContext("2d")!, W = cv.width, H = cv.height;
    g.fillStyle = "#06101f"; g.fillRect(0, 0, W, H); g.fillStyle = "#0e2a57"; g.fillRect(0, 0, W, 64); g.fillRect(0, H - 56, W, 56);
    g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#9fc4f0"; g.font = "700 34px system-ui,sans-serif"; g.fillText(m.tournament.toUpperCase(), W / 2, 32);
    g.fillStyle = "#ffffff"; g.font = "800 52px system-ui,sans-serif"; g.fillText(m.home.toUpperCase().slice(0, 14), 230, 150); g.fillText(m.away.toUpperCase().slice(0, 14), W - 230, 150);
    g.fillStyle = "#ffd75e"; g.font = "900 150px system-ui,sans-serif"; g.fillText(`${m.homeScore} - ${m.awayScore}`, W / 2, 190);
    g.fillStyle = "#7dffb0"; g.font = "800 60px ui-monospace,monospace"; g.fillText(m.status === "idle" ? "--:--" : clock, W / 2, 300);
    g.fillStyle = "#ffffff"; g.font = "700 32px system-ui,sans-serif"; g.fillText(m.status === "live" ? "LIVE" : m.status === "half" ? "HALF TIME" : m.status === "ft" ? "FULL TIME" : "NO MATCH IN PROGRESS", W / 2, H - 28);
    tex.needsUpdate = true;
  });
  return <group position={[x, 12.2, z]} rotation={[.12, ry, 0]}>
    <mesh><boxGeometry args={[13.4, 5.3, .5]} /><meshStandardMaterial color="#1b2330" /></mesh>
    <mesh position={[0, 0, .27]}><planeGeometry args={[12.8, 4.8]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>
    <mesh position={[0, 3.3, 0]}><boxGeometry args={[.3, 1.4, .3]} /><meshStandardMaterial color="#8f959a" /></mesh>
  </group>;
}

function Goal({ sx }: { sx: number }) {
  const w = 5, h = 2.1, d = 1.6;
  return <group position={[sx * BOWL.PX, 0, 0]} scale={[sx, 1, 1]}>
    {[-w / 2, w / 2].map(z => <mesh key={z} position={[0, h / 2, z]}><cylinderGeometry args={[.06, .06, h, 8]} /><meshStandardMaterial color="#f4f4f0" /></mesh>)}
    <mesh position={[0, h, 0]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[.06, .06, w, 8]} /><meshStandardMaterial color="#f4f4f0" /></mesh>
    {[-w / 2, w / 2].map(z => <mesh key={"b" + z} position={[-d, h / 2, z]}><cylinderGeometry args={[.04, .04, h, 6]} /><meshStandardMaterial color="#d8d8d2" /></mesh>)}
    <mesh position={[-d, h, 0]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[.04, .04, w, 6]} /><meshStandardMaterial color="#d8d8d2" /></mesh>
    <mesh position={[-d, h / 2, 0]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[w, h]} /><meshStandardMaterial color="#ffffff" transparent opacity={.28} side={THREE.DoubleSide} depthWrite={false} /></mesh>
    <mesh position={[-d / 2, h, 0]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[d, w]} /><meshStandardMaterial color="#ffffff" transparent opacity={.22} side={THREE.DoubleSide} depthWrite={false} /></mesh>
    {[-w / 2, w / 2].map(z => <mesh key={"s" + z} position={[-d / 2, h / 2, z]}><planeGeometry args={[d, h]} /><meshStandardMaterial color="#ffffff" transparent opacity={.22} side={THREE.DoubleSide} depthWrite={false} /></mesh>)}
  </group>;
}

/** Walk-in football stadium: striped pitch with full markings, athletics track, three instanced seating tiers, roof, scoreboards and floodlights. */
export function StadiumBowl({ onFloorClick }: { onFloorClick?: (x: number, z: number) => void }) {
  const lite = isLiteGraphics();
  const tex = useMemo(pitchTexture, []);
  useEffect(() => () => tex.dispose(), [tex]);
  const D = useMemo(() => {
    const seats: It[] = [], backs: It[] = [], steps: It[] = [];
    const rowsPer = lite ? 5 : BOWL.ROWS, sp = lite ? .85 : .62, tiers = 3;
    const tint = ["#1d4f9f", "#2a63c0", "#163c7a"];
    let k = 0, oMax = 0, yMax = 0;
    for (let t = 0; t < tiers; t++) {
      for (let r = 0; r < rowsPer + BOWL.GAP; r++, k++) {
        const o = BOWL.FIRST + k * BOWL.ROW, y = .35 + k * BOWL.RISE, landing = r >= rowsPer;
        const { pts, spacing } = perimeter(TRACK_OX + o, TRACK_OZ + o, TRACK_R + o, sp);
        oMax = o; yMax = y;
        pts.forEach((p, i) => {
          const ry = Math.atan2(p.nx, p.nz), aisle = ((p.u * 44) % 1) < .07;
          steps.push({ x: p.x, y: y / 2, z: p.z, sx: spacing * 1.04, sy: y, sz: BOWL.ROW + .02, ry: ry, c: landing ? "#d9dee3" : aisle ? "#eef1f4" : "#aab3bc" });
          if (landing || aisle) return;
          const vip = t === 1 && p.z > 0 && Math.abs(p.x) < 11, press = t === 1 && p.z < 0 && Math.abs(p.x) < 7, c = vip ? "#d9a441" : press ? "#59636b" : tint[t]!;
          seats.push({ x: p.x, y: y + .24, z: p.z, sx: .5, sy: .42, sz: .5, ry, c });
          backs.push({ x: p.x - p.nx * .24, y: y + .62, z: p.z - p.nz * .24, sx: .5, sy: .48, sz: .08, ry, c });
          void i;
        });
      }
    }
    return { seats, backs, steps, oMax, yMax };
  }, [lite]);
  const OW = TRACK_OX + D.oMax + .9, OZ = TRACK_OZ + D.oMax + .9, OR = TRACK_R + D.oMax + .9;
  const geos = useMemo(() => {
    const track = new THREE.ShapeGeometry(ringGeo(TRACK_OX, TRACK_OZ, TRACK_R, BOWL.INX, BOWL.INZ, BOWL.INR)); track.rotateX(-Math.PI / 2);
    const lines: THREE.BufferGeometry[] = [];
    for (let i = 0; i <= BOWL.LANES; i++) { const o = i * BOWL.LANE_W; const s = ringGeo(BOWL.INX + o + .04, BOWL.INZ + o + .04, BOWL.INR + o + .04, BOWL.INX + o - .04, BOWL.INZ + o - .04, Math.max(.1, BOWL.INR + o - .04)); const g = new THREE.ShapeGeometry(s); g.rotateX(-Math.PI / 2); lines.push(g); }
    const wall = new THREE.ExtrudeGeometry(ringGeo(OW, OZ, OR, OW - .7, OZ - .7, OR - .7), { depth: 17, bevelEnabled: false }); wall.rotateX(-Math.PI / 2);
    const rIn = D.oMax * .52, roof = new THREE.ExtrudeGeometry(ringGeo(OW + 1.5, OZ + 1.5, OR + 1.5, TRACK_OX + rIn, TRACK_OZ + rIn, TRACK_R + rIn), { depth: .35, bevelEnabled: false }); roof.rotateX(-Math.PI / 2);
    const rim = new THREE.ExtrudeGeometry(ringGeo(OW + 1.5, OZ + 1.5, OR + 1.5, OW + 1.1, OZ + 1.1, OR + 1.1), { depth: 1, bevelEnabled: false }); rim.rotateX(-Math.PI / 2);
    return { track, lines, wall, roof, rim };
  }, [OW, OZ, OR, D.oMax]);
  useEffect(() => () => { geos.track.dispose(); geos.lines.forEach(g => g.dispose()); geos.wall.dispose(); geos.roof.dispose(); geos.rim.dispose(); }, [geos]);
  const floodMat = useRef<THREE.MeshBasicMaterial>(null);
  useFrame(({ clock }) => { if (floodMat.current) floodMat.current.color.setScalar(.9 + Math.sin(clock.elapsedTime * 1.5) * .02); });
  const roofY = 16.4;
  return <group>
    {/* ground, infield, pitch */}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -.08, 0]} receiveShadow onClick={e => { e.stopPropagation(); onFloorClick?.(e.point.x, e.point.z); }}><planeGeometry args={[(OW + 4) * 2, (OZ + 4) * 2]} /><meshStandardMaterial color="#8d9399" /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -.02, 0]} onClick={e => { e.stopPropagation(); onFloorClick?.(e.point.x, e.point.z); }}><planeGeometry args={[BOWL.INX * 2, BOWL.INZ * 2]} /><meshStandardMaterial color="#2b7a39" /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, .01, 0]} receiveShadow onClick={e => { e.stopPropagation(); onFloorClick?.(e.point.x, e.point.z); }}><planeGeometry args={[BOWL.PX * 2, BOWL.PZ * 2]} /><meshStandardMaterial map={tex} roughness={1} /></mesh>
    {/* running track with lane lines and a finish line */}
    <mesh geometry={geos.track} position={[0, -.005, 0]} onClick={e => { e.stopPropagation(); onFloorClick?.(e.point.x, e.point.z); }}><meshStandardMaterial color="#b8442f" roughness={1} /></mesh>
    {geos.lines.map((g, i) => <mesh key={i} geometry={g} position={[0, .004, 0]}><meshBasicMaterial color="#f4f4ee" /></mesh>)}
    <mesh position={[12, .006, TRACK_OZ - BOWL.LANES * BOWL.LANE_W / 2]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[.5, BOWL.LANES * BOWL.LANE_W]} /><meshBasicMaterial color="#ffffff" /></mesh>
    <Goal sx={-1} /><Goal sx={1} />
    {/* corner flags */}
    {([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([a, b], i) => <group key={i} position={[a * BOWL.PX, 0, b * BOWL.PZ]}><mesh position={[0, .75, 0]}><cylinderGeometry args={[.02, .02, 1.5, 5]} /><meshStandardMaterial color="#f4f4f0" /></mesh><mesh position={[.14 * -a, 1.4, 0]}><planeGeometry args={[.3, .2]} /><meshStandardMaterial color="#e11d48" side={THREE.DoubleSide} /></mesh></group>)}
    {/* player tunnel and dugouts */}
    <mesh position={[-9, 1.5, TRACK_OZ + 1.8]}><boxGeometry args={[6.4, 3, 3.4]} /><meshStandardMaterial color="#12161a" /></mesh>
    <mesh position={[-9, 3.2, TRACK_OZ + .1]}><boxGeometry args={[6.8, .4, .4]} /><meshStandardMaterial color="#e8edf2" /></mesh>
    {[[-12, -1], [12, -1]].map(([x, s]) => <group key={x} position={[x!, 0, s! * (TRACK_OZ + 1.4)]}><mesh position={[0, .5, 0]}><boxGeometry args={[5, .12, .9]} /><meshStandardMaterial color="#394150" /></mesh><mesh position={[0, 1.2, -s! * .55]}><boxGeometry args={[5.2, 1.6, .08]} /><meshStandardMaterial color="#9fd0e6" transparent opacity={.35} /></mesh></group>)}
    {/* stands */}
    <Inst items={D.steps} geo="box" color="#ffffff" />
    <Inst items={D.seats} geo="box" color="#ffffff" rough={.7} />
    <Inst items={D.backs} geo="box" color="#ffffff" rough={.7} />
    {/* outer wall, roof and blue trim */}
    <mesh geometry={geos.wall} position={[0, 0, 0]}><meshStandardMaterial color="#f2f5f8" side={THREE.DoubleSide} /></mesh>
    <mesh geometry={geos.roof} position={[0, roofY, 0]}><meshStandardMaterial color="#f4f7fa" transparent opacity={lite ? .5 : .62} side={THREE.DoubleSide} depthWrite={false} /></mesh>
    <mesh geometry={geos.rim} position={[0, roofY - .3, 0]}><meshStandardMaterial color="#1d4f9f" /></mesh>
    {/* scoreboards at both ends, sharing live match data */}
    <Scoreboard x={-(TRACK_OX + 14.5)} z={0} ry={Math.PI / 2} />
    <Scoreboard x={TRACK_OX + 14.5} z={0} ry={-Math.PI / 2} />
    {/* floodlight masts on the roof corners (glow only: no real-time lights) */}
    {([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([a, b], i) => <group key={i} position={[a * (OW - 6), roofY, b * (OZ - 5)]}>
      <mesh position={[0, 4, 0]}><cylinderGeometry args={[.18, .28, 8, 6]} /><meshStandardMaterial color="#8f959a" /></mesh>
      <mesh position={[0, 8.4, 0]} rotation={[0, Math.atan2(-a, -b), -.35]}><boxGeometry args={[4, 2.2, .35]} /><meshBasicMaterial ref={i === 0 ? floodMat : undefined} color="#fff6d0" toneMapped={false} /></mesh>
    </group>)}
  </group>;
}
