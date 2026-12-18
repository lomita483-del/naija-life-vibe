import { serverNow } from "@/lib/serverClock";
import type { Sky } from "@/lib/dayNight";

/**
 * Shared weather. It is a pure function of the shared server clock (15-minute spells that blend into each other),
 * so every player in Oasis City sees the same sky, rain and thunder at the same moment.
 */
export type WeatherKind = "clear" | "cloudy" | "drizzle" | "rain" | "storm" | "haze";
export type Weather = { kind: WeatherKind; cloud: number; rain: number; storm: number; haze: number; label: string };
const SLOT = 900, BLEND = 75;
const hash = (n: number) => { let h = 2166136261 ^ n; h = Math.imul(h ^ (h >>> 15), 2246822519); h = Math.imul(h ^ (h >>> 13), 3266489917); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const KIND = (n: number): WeatherKind => { const r = hash(n * 7919 + 13); return r < .36 ? "clear" : r < .56 ? "cloudy" : r < .72 ? "drizzle" : r < .86 ? "rain" : r < .93 ? "storm" : "haze"; };
const P: Record<WeatherKind, { cloud: number; rain: number; storm: number; haze: number; label: string }> = {
  clear: { cloud: .08, rain: 0, storm: 0, haze: 0, label: "Clear" },
  cloudy: { cloud: .7, rain: 0, storm: 0, haze: 0, label: "Cloudy" },
  drizzle: { cloud: .65, rain: .3, storm: 0, haze: 0, label: "Drizzle" },
  rain: { cloud: .9, rain: .75, storm: 0, haze: 0, label: "Rain" },
  storm: { cloud: 1, rain: 1, storm: 1, haze: 0, label: "Thunderstorm" },
  haze: { cloud: .25, rain: 0, storm: 0, haze: 1, label: "Harmattan haze" },
};
const sm = (t: number) => { const c = Math.max(0, Math.min(1, t)); return c * c * (3 - 2 * c); };
const mixP = (a: typeof P.clear, b: typeof P.clear, t: number) => ({ cloud: a.cloud + (b.cloud - a.cloud) * t, rain: a.rain + (b.rain - a.rain) * t, storm: a.storm + (b.storm - a.storm) * t, haze: a.haze + (b.haze - a.haze) * t });

/** Oasis City is in permanent harmattan: dry, dusty, windy. The strength of the haze drifts a little over time. */
export function weatherAt(tMs = serverNow()): Weather {
  const t = tMs / 1000, wobble = .78 + .22 * Math.sin(t / 420) * Math.cos(t / 1130);
  return { kind: "haze", cloud: .22, rain: 0, storm: 0, haze: wobble, label: "Harmattan haze" };
}
export function weatherAtRandom(tMs = serverNow()): Weather {
  const t = tMs / 1000, n = Math.floor(t / SLOT), u = t - n * SLOT, kind = KIND(n);
  let p = P[kind] as typeof P.clear;
  let cur = { ...p } as { cloud: number; rain: number; storm: number; haze: number };
  if (u < BLEND) cur = mixP(P[KIND(n - 1)], p, sm(u / BLEND) * .5 + .5 * sm(u / BLEND));
  else if (u > SLOT - BLEND) cur = mixP(p, P[KIND(n + 1)], sm((u - (SLOT - BLEND)) / BLEND));
  return { kind, ...cur, label: p.label };
}

const hex = (c: string): [number, number, number] => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
const mix = (a: string, b: string, t: number) => { const x = hex(a), y = hex(b), k = Math.max(0, Math.min(1, t)); return "#" + x.map((v, i) => Math.round(v + (y[i]! - v) * k).toString(16).padStart(2, "0")).join(""); };

/** Greys, darkens and thickens a sky according to the weather. Returns the sky and the fog range to use. */
export function applyWeather(s: Sky, w: Weather): { sky: Sky; fogNear: number; fogFar: number } {
  const grey = Math.min(.9, w.cloud * .55 + w.rain * .25 + w.storm * .2);
  const dayGrey = mix("#aab4be", "#6f7983", w.rain), nightGrey = "#161d2b";
  const tone = mix(dayGrey, nightGrey, s.night);
  const dust = mix("#d2b98d", "#4a4030", s.night);
  const f = (c: string) => mix(mix(c, tone, grey), dust, w.haze * .7);
  const sky: Sky = {
    ...s, bg: f(s.bg), fog: f(s.fog), horizon: f(s.horizon), zenith: mix(mix(s.zenith, mix("#7b8794", "#0c1220", s.night), grey), dust, w.haze * .45),
    sun: s.sun * (1 - w.cloud * .5 - w.rain * .15 - w.haze * .3), ambient: s.ambient + w.cloud * .07 + w.haze * .05,
    hemiSky: mix(s.hemiSky, tone, grey * .8), hemi: s.hemi * (1 - w.rain * .12),
  };
  const fogNear = 230 - w.rain * 150 - w.storm * 40 - w.haze * 140, fogFar = 640 - w.rain * 230 - w.storm * 110 - w.haze * 250;
  return { sky, fogNear: Math.max(35, fogNear), fogFar: Math.max(240, fogFar) };
}

/** Thunder flash level (0..1) at the shared time: two quick strokes every so often during a storm. */
export function flashAt(tMs: number, storm: number): number {
  if (storm < .3) return 0;
  const t = tMs / 1000, k = Math.floor(t / 9), h = hash(k * 31 + 5);
  if (h > .55) return 0;
  const o = t - k * 9 - 1 - hash(k * 17) * 5, a = Math.exp(-Math.max(0, o) * 9) * (o >= 0 ? 1 : 0), b = Math.exp(-Math.max(0, o - .35) * 12) * (o >= .35 ? .8 : 0);
  return Math.min(1, a + b);
}
