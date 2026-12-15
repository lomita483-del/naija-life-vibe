import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { getMichaelLandmark } from "@/components/world/michaelCityLayout";
import { RBX, RB_JETS } from "@/components/world/roundaboutLayout";

/** Live parts of the grand roundabout: animated fountain jets + falling spray, shimmering water, glowing MICHAEL CITY band, rotating golden globe,
 *  the lettering of the entrance sign and the secondary fountains. Everything else (stone, gold, glass, gardens) is baked into the city mesh. */
const GOLD = "#d1a845";

function bandTexture() {
  const c = document.createElement("canvas"); c.width = 1024; c.height = 128; const g = c.getContext("2d")!;
  g.fillStyle = "#12141b"; g.fillRect(0, 0, 1024, 128);
  g.fillStyle = "#f2cf6a"; g.font = "900 78px 'Arial Black', Impact, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText("MICHAEL CITY", 256, 68); g.fillText("MICHAEL CITY", 768, 68);
  g.strokeStyle = "#d1a845"; g.lineWidth = 4; g.strokeRect(6, 6, 1012, 116);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; return t;
}
function signTexture() {
  const c = document.createElement("canvas"); c.width = 1024; c.height = 400; const g = c.getContext("2d")!;
  const bg = g.createLinearGradient(0, 0, 0, 400); bg.addColorStop(0, "#1a1f33"); bg.addColorStop(1, "#080a12"); g.fillStyle = bg; g.fillRect(0, 0, 1024, 400);
  g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#f2cf6a"; g.shadowColor = "#a07a1c"; g.shadowBlur = 8;
  g.font = "900 150px 'Arial Black', Impact, sans-serif"; g.fillText("MICHAEL CITY", 512, 170);
  g.font = "700 60px Arial, sans-serif"; g.fillText("LIVE • WORK • HUSTLE • ENJOY!", 512, 305);
  g.shadowBlur = 0; g.strokeStyle = "#d1a845"; g.lineWidth = 8; g.strokeRect(10, 10, 1004, 380);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function glowTex() {
  const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d")!;
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
}

type Jet = { x: number; z: number; h: number; ph: number };

export function RoundaboutExtras({ night = 0, lite = false }: { night?: number; lite?: boolean }) {
  const l = getMichaelLandmark("michael-city-roundabout");
  const band = useMemo(() => bandTexture(), []), sign = useMemo(() => signTexture(), []), glow = useMemo(() => glowTex(), []);
  useEffect(() => () => { band.dispose(); sign.dispose(); glow.dispose(); }, [band, sign, glow]);
  const cx = l?.cx ?? 12, cz = l?.cz ?? -41.3;
  const y0 = .16 + .55;

  // jets: main basin, sign pool, two secondary fountains
  const jets = useMemo<Jet[]>(() => {
    const out: Jet[] = [];
    for (const [r, a, h] of RB_JETS) { if (lite && r > 7 && Math.round(a * 100) % 2) continue; out.push({ x: cx + Math.cos(a) * r, z: cz + Math.sin(a) * r, h, ph: a * 3 + r }); }
    for (let k = 0; k < 7; k++) out.push({ x: cx + RBX.frontPool[0] - 6 + k * 2, z: cz + RBX.frontPool[1], h: 2.4 + (k % 2) * .7, ph: k * .9 });
    for (const [dx, dz] of RBX.fountains) { out.push({ x: cx + dx, z: cz + dz, h: 3.6, ph: dx }); for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; out.push({ x: cx + dx + Math.cos(a) * 2.2, z: cz + dz + Math.sin(a) * 2.2, h: 1.7, ph: a + dx }); } }
    return out;
  }, [cx, cz, lite]);
  const jetRefs = useRef<(THREE.Mesh | null)[]>([]);
  const drops = useRef<THREE.InstancedMesh>(null);
  const DROPS_PER = lite ? 2 : 3, total = jets.length * DROPS_PER;
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const water = useRef<THREE.MeshBasicMaterial>(null), globe = useRef<THREE.Group>(null), ring = useRef<THREE.Mesh>(null), bandMesh = useRef<THREE.Mesh>(null), lightMat = useRef<THREE.MeshBasicMaterial>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    jets.forEach((j, i) => { const m = jetRefs.current[i]; if (!m) return; const k = .72 + .28 * Math.sin(t * 2.4 + j.ph); m.scale.set(1, k * j.h, 1); m.position.y = y0 + k * j.h / 2; });
    const im = drops.current;
    if (im) {
      let n = 0;
      jets.forEach((j, i) => {
        for (let d = 0; d < DROPS_PER; d++) {
          const ph = ((t * .9 + d / DROPS_PER + i * .137) % 1), up = ph < .5 ? ph * 2 : (1 - ph) * 2, spread = ph * (.5 + j.h * .22);
          const a = (i * 1.7 + d * 2.1);
          dummy.position.set(j.x + Math.cos(a) * spread, y0 + j.h * (.75 + .25 * Math.sin(t * 2.4 + j.ph)) * (1 - Math.pow(2 * ph - 1, 2)) + .05, j.z + Math.sin(a) * spread);
          dummy.scale.setScalar(.13 * (.6 + up * .5)); dummy.updateMatrix(); im.setMatrixAt(n++, dummy.matrix);
        }
      });
      im.instanceMatrix.needsUpdate = true;
    }
    if (water.current) water.current.opacity = .2 + .08 * Math.sin(t * 1.6);
    if (globe.current) globe.current.rotation.y = t * .5;
    if (ring.current) ring.current.rotation.z = t * .35;
    if (bandMesh.current) { (bandMesh.current.material as THREE.MeshBasicMaterial).map!.offset.x = (t * .02) % 1; }
    if (lightMat.current) lightMat.current.opacity = .35 + .15 * Math.sin(t * 1.2) + night * .25;
  });

  const T0 = y0 + 3.3, OB = T0 + 28.4, GY = OB + 12.9;
  return <group>
    {/* water shimmer (soft white film over the baked blue) */}
    <mesh position={[cx, y0 + .58, cz]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[RBX.basinR - .1, 36]} /><meshBasicMaterial ref={water} color="#ffffff" transparent opacity={.2} depthWrite={false} toneMapped={false} /></mesh>
    {/* fountain jets: tapered translucent columns + spray droplets */}
    {jets.map((j, i) => <mesh key={i} ref={m => { jetRefs.current[i] = m; }} position={[j.x, y0 + .8, j.z]}><cylinderGeometry args={[.05 + j.h * .012, .12 + j.h * .018, 1, 6, 1, true]} /><meshBasicMaterial color="#e6f6ff" transparent opacity={.72} depthWrite={false} toneMapped={false} /></mesh>)}
    <instancedMesh ref={drops} args={[undefined, undefined, total]} frustumCulled={false}><sphereGeometry args={[1, 5, 4]} /><meshBasicMaterial color="#ffffff" transparent opacity={.85} depthWrite={false} toneMapped={false} /></instancedMesh>
    {/* animated MICHAEL CITY band on the tower drum */}
    <mesh ref={bandMesh} position={[cx, OB + 8.95, cz]} rotation={[0, Math.PI / 2, 0]}><cylinderGeometry args={[4.15, 4.15, 2.6, 32, 1, true]} /><meshBasicMaterial map={band} toneMapped={false} /></mesh>
    {/* glowing observation ring (soft, so it stays tasteful in daylight) */}
    <mesh position={[cx, OB + 2.15, cz]}><cylinderGeometry args={[6.28, 6.28, 2.3, 28, 1, true]} /><meshBasicMaterial ref={lightMat} color="#fff3c4" transparent opacity={.4} depthWrite={false} toneMapped={false} /></mesh>
    {/* golden globe on its pedestal: wire sphere, bright core, two orbit rings */}
    <group ref={globe} position={[cx, GY + 2.6, cz]}>
      <mesh><sphereGeometry args={[3.1, 20, 14]} /><meshStandardMaterial color={GOLD} wireframe metalness={.9} roughness={.25} emissive="#7a5a10" emissiveIntensity={.5} /></mesh>
      <mesh><sphereGeometry args={[2.6, 16, 12]} /><meshStandardMaterial color="#e8d28a" metalness={.7} roughness={.3} transparent opacity={.35} /></mesh>
      <mesh ref={ring} rotation={[1.1, 0, 0]}><torusGeometry args={[3.7, .12, 8, 40]} /><meshStandardMaterial color="#f2cf6a" metalness={.9} roughness={.2} emissive="#9a7418" emissiveIntensity={.6} /></mesh>
      <mesh rotation={[0, 0, .6]}><torusGeometry args={[3.35, .08, 8, 40]} /><meshStandardMaterial color="#f2cf6a" metalness={.9} roughness={.2} /></mesh>
    </group>
    <mesh position={[cx, GY + 6.3, cz]}><coneGeometry args={[.18, 3, 6]} /><meshStandardMaterial color={GOLD} metalness={.9} roughness={.25} /></mesh>
    {/* entrance sign lettering */}
    <mesh position={[cx, .16 + .95 + 2.7, cz + RBX.signZ + .38]}><planeGeometry args={[RBX.signHalf * 2 - 3.6, 5.2]} /><meshBasicMaterial map={sign} toneMapped={false} /></mesh>
    {night > .2 && <>
      {/* gold up-lighting at night only; by day the stone and gold stand on their own */}
      <mesh position={[cx, y0 + 1, cz]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[13, 28]} /><meshBasicMaterial map={glow} color="#ffd98a" transparent opacity={night * .5} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} /></mesh>
      <mesh position={[cx, .6, cz + RBX.signZ + 1.5]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[11, 24]} /><meshBasicMaterial map={glow} color="#ffd98a" transparent opacity={night * .45} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} /></mesh>
    </>}
  </group>;
}
