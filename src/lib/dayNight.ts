/**
 * Day and night follow the real clock in Nigeria (Africa/Lagos, WAT = UTC+1, no daylight saving).
 * Lagos sunrise is about 06:30 and sunset about 18:45 all year round (it is 6°N).
 */
export function lagosHour(date: Date = new Date()): number {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Lagos", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }).formatToParts(date);
  const n = (t: string) => Number(parts.find(p => p.type === t)?.value ?? 0);
  return n("hour") + n("minute") / 60 + n("second") / 3600;
}
const RISE = 6.5, SET = 18.75;
export type Sky = {
  hour: number;
  /** 0 = full day, 1 = full night */
  night: number;
  isNight: boolean;
  bg: string; fog: string; zenith: string; horizon: string;
  ambient: number; hemiSky: string; hemiGround: string; hemi: number;
  sun: number; sunColor: string;
  /** sun direction offsets from the camera focus (x, y, z) */
  sunDir: [number, number, number];
};
const hex = (c: string): [number, number, number] => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
const mix = (a: string, b: string, t: number) => { const x = hex(a), y = hex(b); return "#" + x.map((v, i) => Math.round(v + (y[i]! - v) * t).toString(16).padStart(2, "0")).join(""); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (v: number) => { const t = clamp01(v); return t * t * (3 - 2 * t); };

export function skyAt(hour: number): Sky {
  // twilight: 45 minutes either side of sunrise and sunset
  const dawn = smooth((hour - (RISE - 0.75)) / 1.5), dusk = 1 - smooth((hour - (SET - 0.75)) / 1.5);
  const day = hour < 12 ? dawn : dusk;
  const night = 1 - day;
  // warm colour around the horizon at the golden hours
  const golden = Math.max(0, 1 - Math.abs(hour - RISE) / 1.2, 1 - Math.abs(hour - SET) / 1.2);
  const horizonDay = mix("#cfe2ee", "#f4b27a", golden * 0.85), horizonNight = "#16233f";
  const zenithDay = mix("#2c74c2", "#5a7fb0", golden * 0.6), zenithNight = "#050a1c";
  const horizon = mix(horizonNight, horizonDay, day), zenith = mix(zenithNight, zenithDay, day);
  const bg = horizon;
  // the sun crosses the sky from east (x-) to west (x+), moon takes over at night
  const t = clamp01((hour - RISE) / (SET - RISE)), ang = t * Math.PI;
  const sunUp = hour > RISE - 0.5 && hour < SET + 0.5;
  const sunDir: [number, number, number] = sunUp ? [-Math.cos(ang) * 70, Math.max(14, Math.sin(ang) * 70), 30] : [-30, 60, 25];
  return {
    hour, night, isNight: night > 0.6,
    bg, fog: bg, zenith, horizon,
    ambient: lerp(0.4, 0.62, day), hemi: lerp(0.45, 0.95, day),
    hemiSky: mix("#3b4d7a", "#bcd8f2", day), hemiGround: mix("#1f2b2e", "#5d6e4f", day),
    sun: lerp(0.35, 2.7, day) * (sunUp ? 1 : 0.7),
    sunColor: night > 0.5 ? "#8fa8ff" : mix("#fff3dc", "#ffb877", golden),
    sunDir,
  };
}
export const skyNow = () => skyAt(lagosHour());

/** Cold, overcast "snowy day" version of any sky (Christmas weather). */
export function snowSky(s: Sky): Sky {
  const k = 0.7, day = mix("#cfd8e2", "#aab6c4", 0.3), night = "#2b3547";
  const base = mix(day, night, s.night), z = mix("#b9c6d4", "#1c2538", s.night);
  return { ...s, bg: mix(s.bg, base, k), fog: mix(s.fog, base, k), horizon: mix(s.horizon, base, k), zenith: mix(s.zenith, z, k), hemiSky: mix(s.hemiSky, "#dbe6f2", .5), hemiGround: mix(s.hemiGround, "#e8eef4", .7), sun: s.sun * 0.55, ambient: s.ambient + .12 };
}
