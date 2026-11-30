import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { Sky } from "@/lib/dayNight";

const VERT = `varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = modelViewMatrix*vec4(position,1.0); gl_Position = projectionMatrix*p; gl_Position.z = gl_Position.w*0.9999; }`;
const FRAG = `
uniform vec3 uZenith; uniform vec3 uHorizon; uniform vec3 uSunDir; uniform vec3 uSunCol; uniform float uNight; uniform float uTime; uniform float uClouds;
varying vec3 vDir;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float a=.5, s=0.; for(int i=0;i<4;i++){ s+=a*vn(p); p*=2.03; a*=.5; } return s; }
void main(){
  vec3 d = normalize(vDir);
  float e = clamp(d.y, 0.0, 1.0);
  vec3 col = mix(uHorizon, uZenith, pow(e, 0.55));
  // sun glow and disc
  float sd = max(dot(d, normalize(uSunDir)), 0.0);
  float day = 1.0 - uNight;
  col += uSunCol * (pow(sd, 6.0) * 0.18 + pow(sd, 180.0) * 1.4 + pow(sd, 18.0) * 0.12) * day;
  // clouds on a flat layer
  if (d.y > 0.02) {
    vec2 uv = d.xz / (d.y + 0.22) * 1.6 + vec2(uTime * 0.012, uTime * 0.006);
    float c = fbm(uv) ; c = smoothstep(0.5 - uClouds * 0.14, 0.82, c);
    float fade = smoothstep(0.02, 0.25, d.y);
    vec3 lit = mix(vec3(1.0), uSunCol, 0.25);
    vec3 shade = mix(uHorizon, vec3(0.62,0.68,0.78), 0.6);
    vec3 cc = mix(shade, lit, smoothstep(0.35, 0.9, fbm(uv + 3.7)));
    cc = mix(cc * 0.18, cc, day);
    col = mix(col, cc, c * fade * (0.9 - uNight * 0.35));
  }
  // stars
  if (uNight > 0.3 && d.y > 0.0) {
    vec2 sp = d.xz / (d.y + 0.5) * 140.0;
    float st = step(0.9965, h(floor(sp))) * (0.6 + 0.4 * sin(uTime * 2.0 + h(floor(sp)) * 40.0));
    col += vec3(st) * (uNight - 0.3) * 1.2 * smoothstep(0.05, 0.4, d.y);
  }
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/** Gradient sky with sun, drifting clouds and stars that follows the camera. */
export function SkyDome({ sky, lite }: { sky: Sky; lite: boolean }) {
  const mesh = useRef<THREE.Mesh>(null);
  const mat = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
    uniforms: { uZenith: { value: new THREE.Color() }, uHorizon: { value: new THREE.Color() }, uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Color() }, uNight: { value: 0 }, uTime: { value: 0 }, uClouds: { value: 0.6 } },
  }), []);
  useEffect(() => () => mat.dispose(), [mat]);
  useEffect(() => {
    const u = mat.uniforms as any;
    u.uZenith.value.set(sky.zenith); u.uHorizon.value.set(sky.horizon); u.uSunCol.value.set(sky.sunColor);
    u.uSunDir.value.set(sky.sunDir[0], sky.sunDir[1], sky.sunDir[2]).normalize(); u.uNight.value = sky.night; u.uClouds.value = lite ? 0.45 : 0.6;
  }, [sky, lite, mat]);
  useFrame(({ camera, clock }) => {
    const m = mesh.current; if (!m) return;
    m.position.copy(camera.position);
    (mat.uniforms as any).uTime.value = clock.elapsedTime;
  });
  return <mesh ref={mesh} material={mat} frustumCulled={false} renderOrder={-100}><sphereGeometry args={[600, lite ? 16 : 32, lite ? 10 : 18]} /></mesh>;
}

/** Procedural tileable water normal map (no image files needed). */
function makeWaterNormals(): THREE.CanvasTexture {
  const N = 128, c = document.createElement("canvas"); c.width = c.height = N;
  const ctx = c.getContext("2d")!, img = ctx.createImageData(N, N);
  const H = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = (x / N) * Math.PI * 2, v = (y / N) * Math.PI * 2;
    H[y * N + x] = Math.sin(u * 3 + Math.sin(v * 2) * 1.5) * 0.5 + Math.sin(v * 4 + Math.cos(u * 3) * 1.2) * 0.35 + Math.sin((u + v) * 6) * 0.15 + Math.sin(u * 9 - v * 7) * 0.08;
  }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const l = H[y * N + ((x + N - 1) % N)]!, r = H[y * N + ((x + 1) % N)]!, d = H[((y + N - 1) % N) * N + x]!, t = H[((y + 1) % N) * N + x]!;
    const nx = (l - r) * 1.6, ny = (d - t) * 1.6, nz = 1, len = Math.hypot(nx, ny, nz), i = (y * N + x) * 4;
    img.data[i] = (nx / len * 0.5 + 0.5) * 255; img.data[i + 1] = (ny / len * 0.5 + 0.5) * 255; img.data[i + 2] = (nz / len * 0.5 + 0.5) * 255; img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(90, 90); t.anisotropy = 4; return t;
}

/** Sea with moving ripples and sun glints. */
export function Sea({ y, size, night, lite, cx = 0, cz = 0 }: { y: number; size: number; night: number; lite: boolean; cx?: number; cz?: number }) {
  const ref = useRef<THREE.Mesh>(null);
  const tex = useMemo(() => makeWaterNormals(), []);
  useEffect(() => { tex.repeat.set(size / 16.7, size / 16.7); }, [tex, size]);
  useEffect(() => () => tex.dispose(), [tex]);
  useFrame(({ clock }) => { const t = clock.elapsedTime; tex.offset.set(t * 0.004, t * 0.0025); });
  const col = useMemo(() => new THREE.Color("#1d6f8a").lerp(new THREE.Color("#0a1f33"), night * 0.85), [night]);
  return <mesh ref={ref} rotation={[-Math.PI / 2, 0, 0]} position={[cx, y, cz]}><planeGeometry args={[size, size]} />
    <meshStandardMaterial color={col} roughness={lite ? 0.35 : 0.12} metalness={0.15} normalMap={tex} normalScale={new THREE.Vector2(0.55, 0.55)} transparent opacity={0.9} /></mesh>;
}
