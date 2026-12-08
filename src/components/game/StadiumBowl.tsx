import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Inst, type It } from "@/components/world/ChristmasExtras";
import { getStadiumMatch, matchClock, nextCountdown } from "@/lib/stadiumMatch";
import { useStadiumFeed, matchWindow, playersAt, sinceGoal, PITCH } from "@/lib/stadium";
import { serverNow } from "@/lib/serverClock";
import { isLiteGraphics } from "@/lib/graphics";

/** Pitch, track and stands dimensions (metres). Pitch is 44 x 28, scaled from a full-size 105 x 68 layout. */
export const TUN = { x: -9, w: 6, h: 3.4 };
export const BOWL = { PX: 22, PZ: 14, INX: 24, INZ: 16, INR: 6, LANES: 4, LANE_W: 1.1, FIRST: 3.4, ROW: .9, RISE: .5, ROWS: 8, GAP: 2 };
const TRACK_OX = BOWL.INX + BOWL.LANES * BOWL.LANE_W, TRACK_OZ = BOWL.INZ + BOWL.LANES * BOWL.LANE_W, TRACK_R = BOWL.INR + BOWL.LANES * BOWL.LANE_W;

/** Set while the player sits in the stands (read by the interior's mover and camera to lift the character and the view). */
export const SEAT = { on: false, y: 0 };
export type SeatKind = "main" | "west" | "east" | "vip";
/** Where each seating block puts the player: middle tier, a few rows up, facing the pitch centre. */
export function seatSpot(kind: SeatKind): { x: number; y: number; z: number; yaw: number } {
  const rowsPer = isLiteGraphics() ? 5 : BOWL.ROWS, k = (rowsPer + BOWL.GAP) + 3, o = BOWL.FIRST + k * BOWL.ROW, y = .35 + k * BOWL.RISE + .1;
  const [x, z] = kind === "main" ? [14, -(TRACK_OZ + o)] : kind === "vip" ? [3, TRACK_OZ + o] : kind === "west" ? [-(TRACK_OX + o), 3] : [TRACK_OX + o, 3];
  return { x, y, z, yaw: Math.atan2(-x, -z) };
}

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
    const m = getStadiumMatch(), clock = matchClock(m), cd = nextCountdown(m), key = [m.home, m.away, m.homeScore, m.awayScore, m.status, clock, m.tournament, m.nextHome, m.nextAway, m.status === "live" ? "" : cd].join("|");
    if (key === last.current) return; last.current = key;
    const g = cv.getContext("2d")!, W = cv.width, H = cv.height;
    g.fillStyle = "#06101f"; g.fillRect(0, 0, W, H); g.fillStyle = "#0e2a57"; g.fillRect(0, 0, W, 64); g.fillRect(0, H - 56, W, 56);
    g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#9fc4f0"; g.font = "700 34px system-ui,sans-serif"; g.fillText(m.tournament.toUpperCase(), W / 2, 32);
    if (m.status === "idle") {
      g.fillStyle = "#ffffff"; g.font = "800 46px system-ui,sans-serif"; g.fillText(m.nextAt ? "NEXT MATCH" : "NO MATCH SCHEDULED", W / 2, 120);
      if (m.nextAt) { g.font = "800 62px system-ui,sans-serif"; g.fillText(m.nextHome.toUpperCase().slice(0, 16) + "  v  " + m.nextAway.toUpperCase().slice(0, 16), W / 2, 205); g.fillStyle = "#7dffb0"; g.font = "800 80px ui-monospace,monospace"; g.fillText("KICK-OFF IN " + cd, W / 2, 300); }
      g.fillStyle = "#ffffff"; g.font = "700 32px system-ui,sans-serif"; g.fillText("TICKETS: PHONE > BETS & STADIUM", W / 2, H - 28);
    } else {
    g.fillStyle = "#ffffff"; g.font = "800 52px system-ui,sans-serif"; g.fillText(m.home.toUpperCase().slice(0, 14), 230, 150); g.fillText(m.away.toUpperCase().slice(0, 14), W - 230, 150);
    g.fillStyle = "#ffd75e"; g.font = "900 150px system-ui,sans-serif"; g.fillText(`${m.homeScore} - ${m.awayScore}`, W / 2, 190);
    g.fillStyle = "#7dffb0"; g.font = "800 60px ui-monospace,monospace"; g.fillText(clock, W / 2, 300);
    g.fillStyle = "#ffffff"; g.font = "700 32px system-ui,sans-serif"; g.fillText(m.status === "live" ? "LIVE" : m.status === "half" ? "HALF TIME" : "FULL TIME", W / 2, H - 28);
    }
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
  useStadiumFeed();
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
          const inTun = p.z > TRACK_OZ && Math.abs(p.x - TUN.x) < TUN.w / 2 + .3, ry0 = Math.atan2(p.nx, p.nz);
          if (inTun && y <= TUN.h + .2) return;                              // the player tunnel runs under the south stand
          if (inTun) { steps.push({ x: p.x, y: (y + TUN.h) / 2, z: p.z, sx: spacing * 1.04, sy: y - TUN.h, sz: BOWL.ROW + .02, ry: ry0, c: "#aab3bc" }); return; }
          const ry = ry0, aisle = ((p.u * 44) % 1) < .07;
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
    const wall = new THREE.ExtrudeGeometry(ringGeo(OW, OZ, OR, OW - .7, OZ - .7, OR - .7), { depth: 13.6, bevelEnabled: false }); wall.rotateX(-Math.PI / 2); wall.translate(0, TUN.h, 0);
    const wallLow = new THREE.ExtrudeGeometry(ringGeo(OW, OZ, OR, OW - .7, OZ - .7, OR - .7), { depth: TUN.h, bevelEnabled: false }); wallLow.rotateX(-Math.PI / 2);
    const rIn = D.oMax * .52, roof = new THREE.ExtrudeGeometry(ringGeo(OW + 1.5, OZ + 1.5, OR + 1.5, TRACK_OX + rIn, TRACK_OZ + rIn, TRACK_R + rIn), { depth: .35, bevelEnabled: false }); roof.rotateX(-Math.PI / 2);
    const rim = new THREE.ExtrudeGeometry(ringGeo(OW + 1.5, OZ + 1.5, OR + 1.5, OW + 1.1, OZ + 1.1, OR + 1.1), { depth: 1, bevelEnabled: false }); rim.rotateX(-Math.PI / 2);
    return { track, lines, wall, wallLow, roof, rim };
  }, [OW, OZ, OR, D.oMax]);
  useEffect(() => () => { geos.track.dispose(); geos.lines.forEach(g => g.dispose()); geos.wall.dispose(); geos.wallLow.dispose(); geos.roof.dispose(); geos.rim.dispose(); }, [geos]);
  const floodMat = useRef<THREE.MeshBasicMaterial>(null);
  useFrame(({ clock }) => { if (floodMat.current) floodMat.current.color.setScalar(.9 + Math.sin(clock.elapsedTime * 1.5) * .02); });
  const roofY = 16.4;
  const clip = useMemo(() => { const x0 = TUN.x - TUN.w / 2 - .3, x1 = TUN.x + TUN.w / 2 + .3; return [new THREE.Plane(new THREE.Vector3(-1, 0, 0), x0), new THREE.Plane(new THREE.Vector3(1, 0, 0), -x1), new THREE.Plane(new THREE.Vector3(0, 0, -1), 40)]; }, []);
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
    <MatchPlayers />
    <Crowd seats={D.seats} />
    {/* corner flags */}
    {([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([a, b], i) => <group key={i} position={[a * BOWL.PX, 0, b * BOWL.PZ]}><mesh position={[0, .75, 0]}><cylinderGeometry args={[.02, .02, 1.5, 5]} /><meshStandardMaterial color="#f4f4f0" /></mesh><mesh position={[.14 * -a, 1.4, 0]}><planeGeometry args={[.3, .2]} /><meshStandardMaterial color="#e11d48" side={THREE.DoubleSide} /></mesh></group>)}
    {/* player tunnel and dugouts */}
    {([[-12, -1], [12, -1]] as const).map(([x, s]) => <group key={x} position={[x, 0, s * (TRACK_OZ + 1.4)]}><mesh position={[0, .5, 0]}><boxGeometry args={[5, .12, .9]} /><meshStandardMaterial color="#394150" /></mesh><mesh position={[0, 1.2, -s * .55]}><boxGeometry args={[5.2, 1.6, .08]} /><meshStandardMaterial color="#9fd0e6" transparent opacity={.35} /></mesh></group>)}
    {/* stands */}
    <Inst items={D.steps} geo="box" color="#ffffff" />
    <Inst items={D.seats} geo="box" color="#ffffff" rough={.7} />
    <Inst items={D.backs} geo="box" color="#ffffff" rough={.7} />
    {/* outer wall, roof and blue trim */}
    <mesh geometry={geos.wall}><meshStandardMaterial color="#f2f5f8" side={THREE.DoubleSide} /></mesh>
    <mesh geometry={geos.wallLow}><meshStandardMaterial color="#f2f5f8" side={THREE.DoubleSide} clipIntersection clippingPlanes={clip} /></mesh>
    <StadiumConcourse {...(onFloorClick ? { onFloorClick } : {})} />
    <mesh geometry={geos.roof} position={[0, roofY, 0]}><meshStandardMaterial color="#f4f7fa" transparent opacity={lite ? .5 : .62} side={THREE.DoubleSide} depthWrite={false} /></mesh>
    <mesh geometry={geos.rim} position={[0, roofY - .3, 0]}><meshStandardMaterial color="#1d4f9f" /></mesh>
    {/* scoreboards at both ends, sharing live match data */}
    <Scoreboard x={-(TRACK_OX + 14.5)} z={0} ry={Math.PI / 2} />
    <Scoreboard x={TRACK_OX + 14.5} z={0} ry={-Math.PI / 2} />
    {/* floodlight masts on the roof corners (glow only: no real-time lights) */}
    {([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([a, b], i) => <group key={i} position={[a * (OW - 6), roofY, b * (OZ - 5)]}>
      <mesh position={[0, 4, 0]}><cylinderGeometry args={[.18, .28, 8, 6]} /><meshStandardMaterial color="#8f959a" /></mesh>
      <mesh position={[0, 8.4, 0]} rotation={[0, Math.atan2(-a, -b), -.35]}><boxGeometry args={[4, 2.2, .35]} /><meshBasicMaterial {...(i === 0 ? { ref: floodMat } : {})} color="#fff6d0" toneMapped={false} /></mesh>
    </group>)}
  </group>;
}

// ---------------------------------------------------------------------------------------------------
// Entrance lobby and concourse hall, joined to the pitch by the player tunnel under the south stand.
// Hall: x -27.5..27.5, z 52..76. Main entrance on the south wall (z 76), tunnel on the north wall at x = TUN.x.
// ---------------------------------------------------------------------------------------------------
export const HALL = { x0: -27.5, x1: 27.5, z0: 52, z1: 76 };
const signCache = new Map<string, THREE.CanvasTexture>();
function signTex(text: string, sub: string | undefined, bg: string, fg: string, ratio: number) {
  const key = [text, sub, bg, fg, ratio].join("|"), hit = signCache.get(key); if (hit) return hit;
  const W = 768, H = Math.max(64, Math.round(W / ratio)), c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d")!; g.fillStyle = bg; g.fillRect(0, 0, W, H); g.strokeStyle = "#8fbaf0"; g.lineWidth = 6; g.strokeRect(6, 6, W - 12, H - 12);
  g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle"; let f = sub ? H * .44 : H * .56;
  g.font = `800 ${f}px system-ui,sans-serif`; while (g.measureText(text).width > W * .88 && f > 14) { f *= .92; g.font = `800 ${f}px system-ui,sans-serif`; }
  g.fillText(text, W / 2, sub ? H * .38 : H * .52); if (sub) { g.font = `600 ${H * .22}px system-ui,sans-serif`; g.fillText(sub, W / 2, H * .75); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; signCache.set(key, t); return t;
}
function Sign({ text, sub, w, h, x, y, z, ry = 0, bg = "#14265a", fg = "#ffffff", flat = false }: { text: string; sub?: string; w: number; h: number; x: number; y: number; z: number; ry?: number; bg?: string; fg?: string; flat?: boolean }) {
  const t = useMemo(() => signTex(text, sub, bg, fg, w / h), [text, sub, bg, fg, w, h]);
  return <mesh position={[x, y, z]} rotation={flat ? [-Math.PI / 2, 0, ry] : [0, ry, 0]}><planeGeometry args={[w, h]} /><meshBasicMaterial map={t} toneMapped={false} side={THREE.DoubleSide} /></mesh>;
}
const Box = ({ x, y, z, w, h, d, c, o }: { x: number; y: number; z: number; w: number; h: number; d: number; c: string; o?: number }) => <mesh position={[x, y + h / 2, z]}><boxGeometry args={[w, h, d]} /><meshStandardMaterial color={c} transparent={o !== undefined} opacity={o ?? 1} /></mesh>;

export function StadiumConcourse({ onFloorClick }: { onFloorClick?: (x: number, z: number) => void }) {
  const { x0, x1, z0, z1 } = HALL, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, tx0 = TUN.x - TUN.w / 2, tx1 = TUN.x + TUN.w / 2;
  const WALL = "#f3f5f7", BLUE = "#1d4f9f", H = 5;
  const wall = (xa: number, xb: number, z: number) => <group key={xa + ":" + z}><Box x={(xa + xb) / 2} y={0} z={z} w={xb - xa} h={H} d={.5} c={WALL} /><Box x={(xa + xb) / 2} y={3.1} z={z} w={xb - xa} h={.35} d={.56} c={BLUE} /></group>;
  const tables = useMemo(() => { const it: It[] = [], st: It[] = []; for (let i = 0; i < 6; i++) { const x = -21 + (i % 2) * 5.5, z = 59 + Math.floor(i / 2) * 5; it.push({ x, y: .75, z, sx: .9, sy: .06, sz: .9, c: "#e9d9bd" }); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + .6; st.push({ x: x + Math.cos(a) * 1.25, y: .22, z: z + Math.sin(a) * 1.25, sx: .3, sy: .44, sz: .3, c: BLUE }); } } return { it, st }; }, []);
  const shelves = useMemo(() => { const it: It[] = []; const cols = ["#1d4f9f", "#ffffff", "#e11d48", "#facc15", "#16a34a", "#0ea5e9"]; for (let r = 0; r < 3; r++) for (let i = 0; i < 12; i++) it.push({ x: 18.5 + (i % 6) * 1.4, y: .7 + r * .6, z: 74.7 - Math.floor(i / 6) * .01, sx: .9, sy: .44, sz: .3, c: cols[(i + r * 2) % cols.length]! }); return it; }, []);
  return <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[cx, -.03, cz]} onClick={e => { e.stopPropagation(); onFloorClick?.(e.point.x, e.point.z); }}><planeGeometry args={[x1 - x0, z1 - z0]} /><meshStandardMaterial color="#e8ecef" roughness={.35} /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[(tx0 + tx1) / 2, -.04, 40]} onClick={e => { e.stopPropagation(); onFloorClick?.(e.point.x, e.point.z); }}><planeGeometry args={[TUN.w, 24]} /><meshStandardMaterial color="#c9ced3" /></mesh>
    {/* walls: north (with the tunnel opening), west, east, south (with the main entrance) */}
    {wall(x0, tx0, z0)}{wall(tx1, x1, z0)}
    {wall(x0, -4, z1)}{wall(4, x1, z1)}
    <group><Box x={x0} y={0} z={cz} w={.5} h={H} d={z1 - z0} c={WALL} /><Box x={x1} y={0} z={cz} w={.5} h={H} d={z1 - z0} c={WALL} /></group>
    {/* corridor walls under the stand and out to the pitch */}
    <Box x={tx0} y={0} z={36} w={.4} h={TUN.h} d={32} c="#dfe4e8" /><Box x={tx1} y={0} z={36} w={.4} h={TUN.h} d={32} c="#dfe4e8" />
    {[26, 32, 38, 44].map(z => <Box key={z} x={TUN.x} y={TUN.h - .15} z={z} w={TUN.w} h={.12} d={.5} c="#fff6d0" />)}
    <Sign text="PLAYER TUNNEL" sub="Pitch · Seating" w={5.4} h={1.3} x={TUN.x} y={3.0} z={21.4} bg={BLUE} />
    {/* main entrance: glass doors, canopy sign and a floor emblem */}
    <mesh position={[0, 2.2, z1]}><planeGeometry args={[8, 4.4]} /><meshStandardMaterial color="#9fd0e6" transparent opacity={.35} side={THREE.DoubleSide} /></mesh>
    <Box x={0} y={4.4} z={z1} w={8.4} h={.6} d={.6} c={BLUE} />
    <Sign text="OASIS CITY STADIUM" sub="Main entrance" w={9} h={1.7} x={0} y={6.1} z={z1 + .1} ry={Math.PI} />
    <Sign text="OASIS CITY STADIUM" w={10} h={1.6} x={0} y={0.03} z={65} flat />
    {[-1, 1].map(s => <mesh key={s} position={[s * 4.3, 0, z1 - 2]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[1.5, 1.8, 24]} /><meshBasicMaterial color={BLUE} /></mesh>)}
    {/* ticket check at the tunnel mouth */}
    {[-11.2, -9, -6.8].map(x => <Box key={x} x={x} y={0} z={z0 + 2.5} w={.45} h={1.1} d={1.1} c="#cfd5da" />)}
    <Sign text="TICKET CHECK" sub="Seating · Pitch" w={5.4} h={1.3} x={TUN.x} y={3.6} z={z0 + 2.45} bg={BLUE} />
    {/* directional sign posts */}
    <group position={[-2.5, 0, 60]}><Box x={0} y={0} z={0} w={.18} h={3.4} d={.18} c="#8f959a" />{["SEATING  <", "VIP LOUNGE  >", "FOOD COURT  <", "RESTROOMS  >", "FIRST AID  >", "EXIT  v"].map((t, i) => <Sign key={t} text={t} w={2.6} h={.5} x={0} y={3.1 - i * .55} z={.12} bg={i === 5 ? "#8a1c1c" : BLUE} />)}</group>
    {/* ticket office */}
    <Box x={10} y={0} z={71} w={7} h={1.1} d={1} c="#dfe4e8" /><Box x={10} y={1.1} z={72.2} w={7} h={1.8} d={.06} c="#9fd0e6" o={.35} /><Sign text="TICKETS" sub="Match & event passes" w={5} h={1.2} x={10} y={3.6} z={72.3} bg={BLUE} ry={Math.PI} />
    {/* food court: counters on the west wall, tables in front */}
    {[56, 62, 68].map((z, i) => <group key={z}><Box x={-26} y={0} z={z} w={1.6} h={1.1} d={4.5} c="#dfe4e8" /><Box x={-26.8} y={0} z={z} w={.3} h={2.4} d={4.5} c="#2b3440" /><Sign text={["BURGERS & GRILL", "DRINKS", "SNACKS"][i]!} w={4.2} h={.9} x={-26.6} y={3.1} z={z} ry={Math.PI / 2} bg="#7a2418" /></group>)}
    <Sign text="FOOD COURT" w={7} h={1.5} x={-26.7} y={4.1} z={62} ry={Math.PI / 2} bg="#14265a" />
    <Inst items={tables.it} geo="box" color="#ffffff" /><Inst items={tables.st} geo="cyl" color="#ffffff" />
    {/* merchandise shop on the east wall */}
    <Box x={16.5} y={0} z={69} w={.12} h={3} d={12} c="#9fd0e6" o={.3} /><Box x={x1 - 1} y={0} z={69} w={.5} h={3.4} d={12} c="#dfe4e8" />
    <Inst items={shelves} geo="box" color="#ffffff" /><Sign text="MERCHANDISE SHOP" sub="Jerseys · Scarves · Footballs" w={6} h={1.4} x={16.5} y={3.6} z={69} ry={-Math.PI / 2} bg={BLUE} />
    {/* VIP lounge (north-east corner): glass front, gold sofas, rope */}
    <Box x={21} y={0} z={z0 + 4} w={13} h={3.6} d={.3} c="#9fd0e6" o={.3} /><Box x={x1 - .3} y={0} z={z0 + 2} w={.4} h={3.6} d={4} c={WALL} />
    {[16.5, 20, 23.5, 26].map((x, i) => <Box key={x} x={x} y={0} z={z0 + (i % 2 ? 1.7 : 2.7)} w={2.2} h={.6} d={.9} c="#d9a441" />)}
    <Sign text="VIP LOUNGE" sub="Ticket holders only" w={5.2} h={1.3} x={21} y={4.1} z={z0 + 4} bg="#5a3d12" fg="#ffe9a8" />
    {[14.4, 27].map(x => <Box key={x} x={x} y={0} z={z0 + 4} w={.12} h={1} d={.12} c="#caa14a" />)}
    {/* service doors along the north wall */}
    {[["RESTROOMS", -25], ["FIRST AID", -22], ["SECURITY", -19], ["MEDIA ROOM", -16], ["STADIUM OFFICE", 6]].map(([t, x]) => <group key={t as string}><Box x={x as number} y={0} z={z0 + .3} w={2} h={2.6} d={.15} c="#3a4452" /><Sign text={t as string} w={2.4} h={.6} x={x as number} y={3.1} z={z0 + .4} bg={t === "FIRST AID" ? "#14653a" : BLUE} /></group>)}
    {Array.from({ length: 6 }, (_, i) => <Box key={i} x={-24 + i * 9.6} y={0} z={z0 + .6} w={.7} h={H} d={.7} c="#e6ebef" />)}
    <Sign text="EXIT" w={2} h={.6} x={0} y={4.7} z={z1 - .4} bg="#8a1c1c" ry={Math.PI} />
  </group>;
}

// ---------------------------------------------------------------------------------------------------
// The match: 22 NPC players, a referee and the ball, plus the NPC crowd. Everything is computed from the shared match clock.
// ---------------------------------------------------------------------------------------------------
const hueOf = (name: string) => { let h = 7; for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) % 360; return h; };

function MatchPlayers() {
  const { plan } = useStadiumFeed();
  const pos = useMemo(() => new Float32Array(46), []), prev = useMemo(() => new Float32Array(46), []);
  const refs = useRef<{ body: THREE.InstancedMesh | null; head: THREE.InstancedMesh | null; legs: THREE.InstancedMesh | null; ball: THREE.Mesh | null }>({ body: null, head: null, legs: null, ball: null });
  const root = useRef<THREE.Group>(null);
  const tmp = useMemo(() => ({ o: new THREE.Object3D(), l: new THREE.Object3D(), c: new THREE.Color(), heading: new Float32Array(23), phase: new Float32Array(23), key: "" }), []);
  useFrame((_, dt) => {
    const r = refs.current; if (!r.body || !r.head || !r.legs) return;
    const t = serverNow() / 1000, w = matchWindow(t);
    if (root.current) root.current.visible = !!w;
    if (!w) return;
    const p = plan?.id === w.id ? plan : null, goals = p ? p.goals : w.goals, seed = p ? p.seed : w.seed, el = t - w.kickoff;
    prev.set(pos); const b = playersAt(goals, seed, Math.min(el, w.duration + 3), pos);
    if (tmp.key !== w.id) {
      tmp.key = w.id; const hh = hueOf(w.home), ha = (hueOf(w.home) + 150 + hueOf(w.away) % 60) % 360;
      for (let i = 0; i < 23; i++) { const gk = i === 0 || i === 11; tmp.c.setHSL((i === 22 ? 0 : (i < 11 ? hh : ha) / 360), i === 22 ? 0 : gk ? 0 : .72, i === 22 ? .08 : gk ? .5 : .46); if (gk && i !== 22) tmp.c.set("#f2c230"); r.body.setColorAt(i, tmp.c); }
      if (r.body.instanceColor) r.body.instanceColor.needsUpdate = true;
    }
    const k = Math.max(dt, .001);
    for (let i = 0; i < 23; i++) {
      const x = pos[i * 2]!, z = pos[i * 2 + 1]!, vx = (x - prev[i * 2]!) / k, vz = (z - prev[i * 2 + 1]!) / k, sp = Math.min(6, Math.hypot(vx, vz));
      if (sp > .3) tmp.heading[i] = Math.atan2(vx, vz); else if (el < 0) tmp.heading[i] = i < 11 ? Math.PI / 2 : -Math.PI / 2; else tmp.heading[i] = Math.atan2(b.bx - x, b.bz - z);
      tmp.phase[i] = tmp.phase[i]! + sp * k * 2.6;
      const bob = Math.abs(Math.sin(tmp.phase[i]!)) * .05 * Math.min(1, sp);
      tmp.o.position.set(x, bob, z); tmp.o.rotation.set(0, tmp.heading[i]!, 0); tmp.o.updateMatrix();
      const m = tmp.o.matrix; const body = new THREE.Matrix4().compose(new THREE.Vector3(x, .98 + bob, z), tmp.o.quaternion, new THREE.Vector3(1, 1, 1));
      r.body.setMatrixAt(i, body); r.head.setMatrixAt(i, new THREE.Matrix4().compose(new THREE.Vector3(x, 1.62 + bob, z), tmp.o.quaternion, new THREE.Vector3(1, 1, 1)));
      void m;
      for (let s = 0; s < 2; s++) {
        const sw = Math.sin(tmp.phase[i]! + s * Math.PI) * .7 * Math.min(1, sp / 2);
        tmp.l.position.set(x, .72 + bob, z); tmp.l.rotation.set(0, tmp.heading[i]!, 0); tmp.l.rotateX(sw); tmp.l.translateX((s ? 1 : -1) * .11); tmp.l.translateY(-.36); tmp.l.updateMatrix();
        r.legs.setMatrixAt(i * 2 + s, tmp.l.matrix);
      }
    }
    r.body.instanceMatrix.needsUpdate = true; r.head.instanceMatrix.needsUpdate = true; r.legs.instanceMatrix.needsUpdate = true;
    if (r.ball) { r.ball.position.set(b.bx, .13 + (b.goalNear ? Math.abs(Math.sin(t * 6)) * .15 : Math.abs(Math.sin(t * 3.1)) * .1), b.bz); r.ball.rotation.x += dt * 5; }
  });
  const skin = useMemo(() => new THREE.Color("#8a5a3c"), []);
  return <group ref={root} visible={false}>
    <instancedMesh ref={el => { refs.current.body = el; }} args={[undefined as any, undefined as any, 23]} frustumCulled={false}><capsuleGeometry args={[.2, .5, 4, 8]} /><meshStandardMaterial roughness={.8} /></instancedMesh>
    <instancedMesh ref={el => { refs.current.head = el; }} args={[undefined as any, undefined as any, 23]} frustumCulled={false}><sphereGeometry args={[.15, 10, 8]} /><meshStandardMaterial color={skin} roughness={.8} /></instancedMesh>
    <instancedMesh ref={el => { refs.current.legs = el; }} args={[undefined as any, undefined as any, 46]} frustumCulled={false}><boxGeometry args={[.12, .72, .14]} /><meshStandardMaterial color="#f4f4f0" roughness={.9} /></instancedMesh>
    <mesh ref={el => { refs.current.ball = el; }} castShadow><sphereGeometry args={[.13, 12, 10]} /><meshStandardMaterial color="#ffffff" roughness={.5} /></mesh>
  </group>;
}

/** NPC spectators: fill part of the seats while a match is on, jump up and cheer after every goal. */
function Crowd({ seats }: { seats: It[] }) {
  const { plan } = useStadiumFeed();
  const bodies = useRef<THREE.InstancedMesh>(null), heads = useRef<THREE.InstancedMesh>(null);
  const S = useMemo(() => {
    const out: { x: number; y: number; z: number; ry: number; h: number; ph: number; c: number }[] = [];
    seats.forEach((s, i) => { const h = Math.sin(i * 12.9898) * 43758.5453; const f = h - Math.floor(h); if (f < .42) out.push({ x: s.x, y: s.y, z: s.z, ry: s.ry ?? 0, h: f, ph: (f * 97) % 6.28, c: Math.floor(f * 1000) % 7 }); });
    return out;
  }, [seats]);
  const st = useMemo(() => ({ key: "", on: 0, o: new THREE.Object3D(), c: new THREE.Color(), tint: ["#d62828", "#1d4f9f", "#f2c230", "#ffffff", "#2a9d8f", "#222222", "#e76f51"] }), []);
  useFrame(() => {
    const b = bodies.current, h = heads.current; if (!b || !h) return;
    const t = serverNow() / 1000, w = matchWindow(t), on = w ? 1 : 0;
    const p = w && plan?.id === w.id ? plan : null, since = w && p ? sinceGoal(p.goals, t - w.kickoff) : 1e9, cheering = since < 6;
    if (st.key !== String(on) || cheering || st.on === 2) {
      st.key = String(on); st.on = cheering ? 2 : 1;
      const n = on ? S.length : 0; b.count = n; h.count = n;
      for (let i = 0; i < n; i++) {
        const s = S[i]!, up = cheering ? Math.abs(Math.sin(t * 7 + s.ph)) * .35 * (1 - since / 6) : 0;
        st.o.position.set(s.x, s.y + .55 + up, s.z); st.o.rotation.set(0, s.ry, 0); st.o.updateMatrix(); b.setMatrixAt(i, st.o.matrix);
        st.o.position.set(s.x, s.y + .98 + up, s.z); st.o.updateMatrix(); h.setMatrixAt(i, st.o.matrix);
        if (st.key !== "set") { st.c.set(st.tint[s.c]!); b.setColorAt(i, st.c); }
      }
      if (b.instanceColor) b.instanceColor.needsUpdate = true;
      b.instanceMatrix.needsUpdate = true; h.instanceMatrix.needsUpdate = true;
    }
  });
  const max = Math.max(1, S.length);
  return <>
    <instancedMesh ref={bodies} args={[undefined as any, undefined as any, max]} frustumCulled={false}><boxGeometry args={[.38, .5, .3]} /><meshStandardMaterial roughness={.9} /></instancedMesh>
    <instancedMesh ref={heads} args={[undefined as any, undefined as any, max]} frustumCulled={false}><sphereGeometry args={[.12, 8, 6]} /><meshStandardMaterial color="#7a4e34" roughness={.9} /></instancedMesh>
  </>;
}
