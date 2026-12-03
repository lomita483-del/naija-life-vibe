import { Suspense, useEffect, useMemo, useRef, type MutableRefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { PlayerAvatar3D, lookExtras } from "@/components/game/PlayerAvatar3D";
import { characterUrl, getPreferredCharacter } from "@/lib/characters";
import type { Worn } from "@/lib/clothing";

/** Procedural lit-window facade so the skyline reads as real towers at night without any image downloads. */
function useFacade(seed: number) {
  return useMemo(() => {
    const c = document.createElement("canvas"); c.width = 64; c.height = 128;
    const g = c.getContext("2d")!; g.fillStyle = "#0b1119"; g.fillRect(0, 0, 64, 128);
    let r = seed * 9301 + 49297;
    const rnd = () => { r = (r * 9301 + 49297) % 233280; return r / 233280; };
    for (let y = 4; y < 124; y += 8) for (let x = 4; x < 60; x += 8) {
      const on = rnd() > .52, warm = rnd() > .35;
      g.fillStyle = on ? (warm ? "rgba(255,206,120,.95)" : "rgba(160,205,255,.9)") : "rgba(22,32,46,.9)"; g.fillRect(x, y, 4, 5);
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.NearestFilter; return t;
  }, [seed]);
}

function Skyline() {
  const tex = [useFacade(1), useFacade(2), useFacade(3)];
  const towers = useMemo(() => {
    const out: { x: number; z: number; w: number; h: number; d: number; t: number; spire: boolean }[] = [];
    let r = 7; const rnd = () => { r = (r * 16807) % 2147483647; return r / 2147483647; };
    for (let i = 0; i < 46; i++) {
      const a = -Math.PI * .95 + rnd() * Math.PI * 1.9, dist = 26 + rnd() * 44;
      const h = 6 + rnd() * rnd() * 34 + (dist < 40 ? 0 : 6);
      out.push({ x: Math.sin(a) * dist, z: -Math.cos(a) * dist, w: 2.6 + rnd() * 3.4, h, d: 2.6 + rnd() * 3.4, t: Math.floor(rnd() * 3), spire: rnd() > .7 && h > 24 });
    }
    return out;
  }, []);
  return <group>
    {towers.map((b, i) => <group key={i} position={[b.x, 0, b.z]}>
      <mesh position={[0, b.h / 2, 0]}><boxGeometry args={[b.w, b.h, b.d]} /><meshStandardMaterial map={tex[b.t]!} emissiveMap={tex[b.t]!} emissive="#ffffff" emissiveIntensity={.55} roughness={.8} /></mesh>
      <mesh position={[0, b.h + .15, 0]}><boxGeometry args={[b.w + .2, .3, b.d + .2]} /><meshStandardMaterial color="#1b2430" roughness={.6} /></mesh>
      {b.spire && <mesh position={[0, b.h + 2.4, 0]}><cylinderGeometry args={[.04, .09, 4.4, 5]} /><meshBasicMaterial color="#ff4d4d" /></mesh>}
    </group>)}
  </group>;
}

function Stars() {
  const geo = useMemo(() => {
    const p: number[] = []; let r = 11; const rnd = () => { r = (r * 16807) % 2147483647; return r / 2147483647; };
    for (let i = 0; i < 260; i++) { const a = rnd() * Math.PI * 2, e = .12 + rnd() * .85, d = 120; p.push(Math.cos(a) * Math.cos(e) * d, Math.sin(e) * d, Math.sin(a) * Math.cos(e) * d); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); return g;
  }, []);
  useEffect(() => () => geo.dispose(), [geo]);
  return <points geometry={geo}><pointsMaterial color="#cfe0ff" size={.9} sizeAttenuation={false} transparent opacity={.8} /></points>;
}

/** In landscape the character stands right of centre so the menu panel on the left never covers it. */
function ShiftView() {
  const { camera, size } = useThree();
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera, shift = size.width > size.height ? .2 : 0;
    cam.setViewOffset(size.width, size.height, -size.width * shift, 0, size.width, size.height); cam.updateProjectionMatrix();
    return () => { cam.clearViewOffset(); cam.updateProjectionMatrix(); };
  }, [camera, size.width, size.height]);
  return null;
}

/** Slow camera drift so the lobby feels alive; pauses while the player drags the character. */
function Drift({ dragging }: { dragging: MutableRefObject<boolean> }) {
  useFrame(({ camera, clock }) => {
    if (dragging.current) return;
    const t = clock.elapsedTime;
    camera.position.x += (Math.sin(t * .18) * .5 - camera.position.x) * .01;
    camera.position.y += (1.25 + Math.sin(t * .13) * .06 - camera.position.y) * .02;
  });
  return null;
}

export function LobbyScene({ player, worn }: { player: any; worn: Worn | null }) {
  const female = ["female", "woman"].includes(String(player?.gender ?? "").toLowerCase());
  const dragging = useRef(false);
  const style = { ...(player?.skin_tone ? { skin: player.skin_tone } : {}), ...(player?.hair_style ? { hair: player.hair_style } : {}), ...(player?.hair_color ? { hairColor: player.hair_color } : {}), shirt: player?.shirt_color || player?.avatar, ...(player?.outfit_style ? { outfit: player.outfit_style } : {}), ...lookExtras(player).faceBuild };
  return <Canvas dpr={[1, 1.5]} camera={{ position: [0, 1.25, 5.4], fov: 34 }} gl={{ antialias: true, powerPreference: "high-performance" }} onCreated={({ camera }) => camera.lookAt(0, 1, 0)}>
    <color attach="background" args={["#060a12"]} />
    <fog attach="fog" args={["#0a1322", 30, 110]} />
    <hemisphereLight args={["#6f8fc4", "#1a1410", .75]} />
    <directionalLight position={[4, 6, 5]} intensity={2.1} color="#fff2dc" />
    <directionalLight position={[-5, 3, -4]} intensity={1.6} color="#ffb06a" />
    <pointLight position={[0, 3.2, 1.5]} intensity={14} distance={9} color="#ffd98a" />
    <Stars />
    <mesh position={[-34, 38, -88]}><sphereGeometry args={[4.2, 24, 16]} /><meshBasicMaterial color="#f3efe0" fog={false} /></mesh>
    <Skyline />
    {/* the plaza: dark stone floor, a gold-ringed podium for the character */}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -.01, 0]}><circleGeometry args={[90, 48]} /><meshStandardMaterial color="#0d131b" roughness={.55} metalness={.35} /></mesh>
    <mesh position={[0, .06, 0]}><cylinderGeometry args={[1.55, 1.7, .12, 48]} /><meshStandardMaterial color="#1a1f27" roughness={.4} metalness={.6} /></mesh>
    <mesh position={[0, .125, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[1.35, 1.5, 64]} /><meshBasicMaterial color="#f4b942" /></mesh>
    <Suspense fallback={null}>
      <group position={[0, .12, 0]}>
        <PlayerAvatar3D url={characterUrl(getPreferredCharacter(), female ? "female" : "male")} gender={female ? "female" : "male"} name="" animation="idle" scale={1.12} style={style} clothes={lookExtras(player).clothes} worn={worn} />
      </group>
    </Suspense>
    <ContactShadows position={[0, .13, 0]} opacity={.6} scale={5} blur={2.4} />
    <ShiftView />
    <Drift dragging={dragging} />
    <OrbitControls target={[0, 1, 0]} enablePan={false} enableZoom={false} minPolarAngle={Math.PI / 2.3} maxPolarAngle={Math.PI / 2.05} onStart={() => { dragging.current = true; }} onEnd={() => { dragging.current = false; }} />
  </Canvas>;
}
