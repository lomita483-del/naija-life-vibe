import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { ESTATE_FENCE } from "@/components/world/islands";

/**
 * Animated next-generation OASIS ESTATE monument sign.
 * The lettering types on, holds, then receives a travelling holographic light sweep.
 */
export function EstateNameSign({ night }: { night: number }) {
  const display = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 1600;
    canvas.height = 560;
    const ctx = canvas.getContext("2d")!;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    return { canvas, ctx, texture };
  }, []);
  useEffect(() => () => display.texture.dispose(), [display]);

  const frameMaterials = useRef<THREE.MeshStandardMaterial[]>([]);
  const glowMaterial = useRef<THREE.MeshStandardMaterial>(null);
  const tileMat = useMemo(() => new THREE.MeshStandardMaterial({
    color: "#d9d4c8", roughness: .3, metalness: .18,
  }), []);
  const darkMat = useMemo(() => new THREE.MeshStandardMaterial({
    color: "#101b25", roughness: .24, metalness: .72,
  }), []);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const { ctx, texture, canvas } = display;
    const pulse = .72 + Math.sin(t * 2.2) * .18;
    const cycle = (t % 8) / 8;
    const reveal = Math.min(1, Math.max(0, (cycle - .06) / .38));
    const scan = (t * .24) % 1;

    // Deep, glassy display with a subtle animated circuit-board pattern.
    const bg = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    bg.addColorStop(0, "#07131d");
    bg.addColorStop(.48, "#102a35");
    bg.addColorStop(1, "#07121c");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    ctx.strokeStyle = "rgba(53,238,224,.2)";
    ctx.lineWidth = 3;
    for (let i = 0; i < 8; i++) {
      const y = 50 + i * 65;
      const offset = (t * 34 + i * 97) % 150;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(150 + offset, y);
      ctx.lineTo(190 + offset, y + 24);
      ctx.lineTo(330 + offset, y + 24);
      ctx.stroke();
    }
    // Animated data nodes at the corners.
    for (let i = 0; i < 12; i++) {
      const x = (i * 149 + t * 75) % canvas.width;
      const y = 34 + (i % 4) * 158;
      ctx.fillStyle = `rgba(77,255,238,${.25 + .55 * Math.abs(Math.sin(t * 2 + i))})`;
      ctx.beginPath(); ctx.arc(x, y, 4 + (i % 3), 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    // Technical corner brackets and inner illuminated border.
    ctx.save();
    ctx.strokeStyle = `rgba(75,255,235,${.65 + pulse * .25})`;
    ctx.shadowColor = "#20f5df";
    ctx.shadowBlur = 22 * pulse;
    ctx.lineWidth = 5;
    const corners: [number, number, number, number][] = [[36,36,1,1],[1564,36,-1,1],[36,524,1,-1],[1564,524,-1,-1]];
    for (const [x,y,sx,sy] of corners) {
      ctx.beginPath();
      ctx.moveTo(x + sx * 95, y);
      ctx.lineTo(x, y);
      ctx.lineTo(x, y + sy * 70);
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(64,235,226,.25)";
    ctx.lineWidth = 2;
    ctx.strokeRect(22, 22, 1556, 516);
    ctx.restore();

    // Animated type-on lettering, followed by a bright travelling holographic sweep.
    const title = "OASIS ESTATE";
    const shown = Math.floor(title.length * reveal);
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "900 154px system-ui, Arial, sans-serif";
    ctx.shadowColor = "#2af8e7";
    ctx.shadowBlur = 34 * pulse;
    ctx.fillStyle = "#e8ffff";
    const widths = title.split("").map(ch => ctx.measureText(ch).width);
    const total = widths.reduce((a,b) => a+b,0);
    let cursor = (canvas.width - total) / 2;
    for (let i = 0; i < shown; i++) {
      const ch = title.charAt(i), width = widths[i] ?? 0;
      const x = cursor + width / 2;
      const letterGradient = ctx.createLinearGradient(0, 180, 0, 370);
      letterGradient.addColorStop(0, "#ffffff");
      letterGradient.addColorStop(.48, "#b9fff7");
      letterGradient.addColorStop(1, "#56dfff");
      ctx.fillStyle = letterGradient;
      ctx.fillText(ch, x, 255);
      cursor += width;
    }
    // A narrow white-cyan beam moves across the finished title.
    if (reveal >= 1) {
      const beamX = -180 + scan * (canvas.width + 360);
      const beam = ctx.createLinearGradient(beamX - 100, 0, beamX + 100, 0);
      beam.addColorStop(0, "rgba(255,255,255,0)");
      beam.addColorStop(.5, "rgba(190,255,255,.82)");
      beam.addColorStop(1, "rgba(255,255,255,0)");
      ctx.globalCompositeOperation = "screen";
      ctx.fillStyle = beam;
      ctx.fillRect(0, 120, canvas.width, 270);
    }
    ctx.restore();

    ctx.save();
    ctx.textAlign = "center";
    ctx.font = "600 32px system-ui, Arial, sans-serif";
    ctx.fillStyle = "rgba(151,255,246,.9)";
    ctx.shadowColor = "#19e9e2";
    ctx.shadowBlur = 12;
    ctx.fillText("MICHAEL CITY  /  PRIVATE ESTATE DISTRICT", 800, 450);
    ctx.restore();

    texture.needsUpdate = true;
    frameMaterials.current.forEach(material => {
      material.emissiveIntensity = night * (3.1 + pulse * 2.1);
    });
    if (glowMaterial.current) glowMaterial.current.emissiveIntensity = night * (1.8 + pulse * 1.5);
  });

  const tiles = useMemo(() => {
    const a: [number, number][] = [];
    for (let x = -4; x <= 4; x++) a.push([x, 1.25], [x, -1.25]);
    for (let y = -1; y <= 1; y++) a.push([-4.5, y], [4.5, y]);
    return a;
  }, []);
  const F = ESTATE_FENCE;

  // Mounted on the outer face of the estate perimeter fence beside the main gate.
  return <group position={[F.x1 - .02, 0, F.gateZ + F.gateW / 2 + 5.8]} rotation={[0, Math.PI / 2, 0]}>
    <mesh position={[0, 2.05, 0]}>
      <boxGeometry args={[9.7, 3.05, .52]} />
      <primitive object={darkMat} attach="material" />
    </mesh>
    {tiles.map(([x,y],i) => <mesh key={i} position={[x, 2.05+y, .29]}>
      <boxGeometry args={[.94,.94,.12]} />
      <primitive object={tileMat} attach="material" />
    </mesh>)}
    <mesh position={[0, 2.05, .39]}>
      <boxGeometry args={[8.35, 1.72, .12]} />
      <meshStandardMaterial color="#07131d" roughness={.2} metalness={.8} emissive="#062d35" emissiveIntensity={night*.5} />
    </mesh>
    <mesh position={[0, 2.05, .47]}>
      <planeGeometry args={[8.05, 1.42]} />
      <meshBasicMaterial map={display.texture} toneMapped={false} />
    </mesh>
    <group>
      <mesh position={[0, 3.67, .36]}>
        <boxGeometry args={[9.65,.09,.12]} />
        <meshStandardMaterial ref={glowMaterial} color="#70e8d0" emissive="#20f5df" emissiveIntensity={0} toneMapped={false} />
      </mesh>
      <mesh position={[0, .43, .36]}>
        <boxGeometry args={[9.65,.09,.12]} />
        <meshStandardMaterial ref={material => { if (material) frameMaterials.current[1] = material; }} color="#70e8d0" emissive="#20f5df" emissiveIntensity={0} toneMapped={false} />
      </mesh>
      <mesh position={[-4.78,2.05,.36]}>
        <boxGeometry args={[.09,3.32,.12]} />
        <meshStandardMaterial ref={material => { if (material) frameMaterials.current[2] = material; }} color="#70e8d0" emissive="#20f5df" emissiveIntensity={0} toneMapped={false} />
      </mesh>
      <mesh position={[4.78,2.05,.36]}>
        <boxGeometry args={[.09,3.32,.12]} />
        <meshStandardMaterial ref={material => { if (material) frameMaterials.current[3] = material; }} color="#70e8d0" emissive="#20f5df" emissiveIntensity={0} toneMapped={false} />
      </mesh>
    </group>
    <pointLight position={[0,2.1,.9]} color="#22e6e8" intensity={night*18} distance={15} />
    <pointLight position={[0,3.8,1]} color="#7b65ff" intensity={night*7} distance={9} />
  </group>;
}
