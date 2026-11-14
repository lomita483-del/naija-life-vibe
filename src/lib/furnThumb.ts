import * as THREE from "three";
import { fixFurnitureColors } from "@/lib/furnColors";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

/** Renders a small picture of a furniture GLB once (shared offscreen renderer), cached by url. */
const cache = new Map<string, Promise<string | null>>();
let renderer: THREE.WebGLRenderer | null = null;
let chain: Promise<unknown> = Promise.resolve();
const loader = new GLTFLoader();

function render(url: string): Promise<string | null> {
  return loader.loadAsync(url).then(g => {
    if (!renderer) {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
      renderer.setSize(160, 160, false);
      renderer.setClearColor(0x000000, 0);
    }
    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xffffff, 0x8899aa, 2.2));
    const d = new THREE.DirectionalLight(0xffffff, 2.2); d.position.set(3, 5, 4); scene.add(d);
    const obj = g.scene; fixFurnitureColors(obj, url);
    obj.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh && m.material) (Array.isArray(m.material) ? m.material : [m.material]).forEach(x => { const q = x as THREE.MeshStandardMaterial; if (q.isMeshStandardMaterial) { q.metalness = Math.min(q.metalness, .2); q.roughness = Math.max(q.roughness, .7); } }); });
    scene.add(obj);
    const box = new THREE.Box3().setFromObject(obj), size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
    const r = Math.max(size.x, size.y, size.z) || 1;
    const cam = new THREE.PerspectiveCamera(30, 1, r / 50, r * 50);
    cam.position.copy(c).add(new THREE.Vector3(1, .75, 1.25).normalize().multiplyScalar(r * 2.3));
    cam.lookAt(c);
    renderer.render(scene, cam);
    const url2 = renderer.domElement.toDataURL("image/png");
    scene.remove(obj);
    obj.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry?.dispose(); } });
    return url2;
  }).catch(() => null);
}

export function furnThumb(url: string | null | undefined): Promise<string | null> {
  if (!url) return Promise.resolve(null);
  let p = cache.get(url);
  if (!p) {
    p = new Promise<string | null>(res => { chain = chain.then(() => render(url).then(res)); });
    cache.set(url, p);
  }
  return p;
}
