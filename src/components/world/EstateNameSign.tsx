import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { ESTATE_FENCE } from "@/components/world/islands";

/** Monumental tiled OASIS ESTATE name frame fixed to the outside face of the estate gate wall. */
export function EstateNameSign({ night }: { night: number }) {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 1200; canvas.height = 420;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#101b19"; ctx.fillRect(0, 0, 1200, 420);
    ctx.fillStyle = "#e7dfca"; ctx.font = "900 112px system-ui, Arial, sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.shadowColor = "#f3d58a"; ctx.shadowBlur = 18;
    ctx.fillText("OASIS ESTATE", 600, 210);
    const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  }, []);
  useEffect(() => () => texture.dispose(), [texture]);
  const neon = useRef<THREE.MeshStandardMaterial>(null);
  const tileMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#d9d4c8", roughness: .34, metalness: .12 }), []);
  const darkMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#15221d", roughness: .5, metalness: .35 }), []);
  useFrame(() => { if (neon.current) neon.current.emissiveIntensity = .12 + night * 4.5; });
  const tiles = useMemo(() => {
    const a: [number, number][] = [];
    for (let x = -4; x <= 4; x++) { a.push([x, 1.25], [x, -1.25]); }
    for (let y = -1; y <= 1; y++) { a.push([-4.5, y], [4.5, y]); }
    return a;
  }, []);
  const F = ESTATE_FENCE;
  // The front wall is at x1; the gate occupies z=-3..13. The sign sits on the wall immediately north of the gate.
  return <group position={[F.x1 - .02, 0, F.gateZ + F.gateW / 2 + 5.8]} rotation={[0, Math.PI / 2, 0]}>
    <mesh position={[0, 2.05, 0]}><boxGeometry args={[9.7, 3.05, .52]} /><primitive object={darkMat} attach="material" /></mesh>
    {tiles.map(([x,y],i)=><mesh key={i} position={[x, 2.05+y, .29]}><boxGeometry args={[.94,.94,.12]} /><primitive object={tileMat} attach="material" /></mesh>)}
    <mesh position={[0, 2.05, .39]}><boxGeometry args={[8.35, 1.72, .12]} /><meshStandardMaterial color="#0c1715" roughness={.28} metalness={.35} /></mesh>
    <mesh position={[0, 2.05, .47]}><planeGeometry args={[8.05, 1.42]} /><meshBasicMaterial map={texture} toneMapped={false} /></mesh>
    <group>
      <mesh position={[0, 3.67, .36]}><boxGeometry args={[9.65,.09,.12]} /><meshStandardMaterial ref={neon} color="#70e8d0" emissive="#20f5cf" emissiveIntensity={0} toneMapped={false} /></mesh>
      <mesh position={[0, .43, .36]}><boxGeometry args={[9.65,.09,.12]}><meshStandardMaterial color="#70e8d0" emissive="#20f5cf" emissiveIntensity={0} toneMapped={false} /></boxGeometry></mesh>
      <mesh position={[-4.78,2.05,.36]}><boxGeometry args={[.09,3.32,.12]} /><meshStandardMaterial color="#70e8d0" emissive="#20f5cf" emissiveIntensity={night*4.5} toneMapped={false} /></mesh>
      <mesh position={[4.78,2.05,.36]}><boxGeometry args={[.09,3.32,.12]} /><meshStandardMaterial color="#70e8d0" emissive="#20f5cf" emissiveIntensity={night*4.5} toneMapped={false} /></mesh>
    </group>
    <pointLight position={[0,2.1,.9]} color="#22e6c3" intensity={night*18} distance={13} />
    <pointLight position={[0,3.8,1]} color="#7b65ff" intensity={night*7} distance={8} />
  </group>;
}
