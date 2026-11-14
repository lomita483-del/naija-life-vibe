import { useEffect, useMemo } from "react";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { fixFurnitureColors } from "@/lib/furnColors";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";

export type GlbFit = { x?: number; y?: number; z?: number; max?: number };
/**
 * A static GLB prop normalised to real-world metres: scaled uniformly so the chosen dimension matches `fit`
 * (x = width, y = height, z = length), centred on x/z with its base on the ground, then yawed.
 * `flip` turns the model half a turn (many models face -z).
 */
export function GlbModel({ url, fit, yaw = 0, flip = false, shadows = true, zStretch = 1, yStretch = 1, hideTop = false, paint, clipY }: { clipY?: number; paint?: Record<string, string>; hideTop?: boolean; url: string; fit: GlbFit; yaw?: number; flip?: boolean; shadows?: boolean; zStretch?: number; yStretch?: number }) {
  const gltf = useGLTF(url);
  const { scene, k, off } = useMemo(() => {
    const s = clone(gltf.scene) as THREE.Object3D;
    fixFurnitureColors(s, url);
    s.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(s), size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
    if (hideTop) { const cut = box.min.y + size.y * 0.72; s.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh && new THREE.Box3().setFromObject(m).min.y > cut) m.visible = false; }); }
    const k = fit.max ? fit.max / (Math.max(size.x, size.z) || 1) : fit.z ? fit.z / size.z : fit.y ? fit.y / size.y : fit.x ? fit.x / size.x : 1;
    if (paint) s.traverse(o => {
      const m = o as THREE.Mesh; if (!m.isMesh) return;
      const re = (mat: THREE.Material) => { const hexc = paint[mat.name]; if (!hexc) return mat; const c = mat.clone() as THREE.MeshStandardMaterial; c.color = new THREE.Color(hexc); return c; };
      m.material = Array.isArray(m.material) ? m.material.map(re) : re(m.material);
    });
    s.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = shadows; m.receiveShadow = shadows; } });
    return { scene: s, k, off: new THREE.Vector3(-c.x * k, -box.min.y * k, -c.z * k) };
  }, [gltf.scene, fit.x, fit.y, fit.z, fit.max, shadows, hideTop, paint]);
  // "dollhouse" cut: everything above clipY (ceilings, upper walls) is clipped away so a top-down camera sees the room
  useEffect(() => {
    const plane = clipY === undefined ? null : new THREE.Plane(new THREE.Vector3(0, -1, 0), clipY);
    scene.traverse(o => { const m = o as THREE.Mesh; if (!m.isMesh) return; (Array.isArray(m.material) ? m.material : [m.material]).forEach(mt => { mt.clippingPlanes = plane ? [plane] : null; mt.needsUpdate = true; }); });
  }, [scene, clipY]);
  return <group rotation={[0, yaw + (flip ? Math.PI : 0), 0]}><group scale={[1, yStretch, zStretch]}><group position={off} scale={k}><primitive object={scene} /></group></group></group>;
}
export const GLB_BUILDINGS = { big: "/models/buildings/big_building.glb", apartment: "/models/buildings/apartment.glb", hospital: "/models/buildings/hospital.glb", houseA: "/models/buildings/house_a.glb", houseB: "/models/buildings/house_b.glb", two: "/models/buildings/two_story.glb" } as const;
