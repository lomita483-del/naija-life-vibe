/** Deterministic Lagos weather: the same for every player, changes by date and hour. Visual only. */
export type Weather = { kind: "clear" | "rain" | "harmattan"; label: string; icon: string };
const lagos = () => { const p = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Lagos", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", hour12: false }).formatToParts(new Date()); const g = (t: string) => Number(p.find(x => x.type === t)?.value ?? 0); return { y: g("year"), m: g("month"), d: g("day"), h: g("hour") % 24 }; };
const hash = (n: number) => { let x = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); return ((x ^ (x >>> 16)) >>> 0) / 4294967295; };
export function cityWeather(): Weather {
  const { y, m, d, h } = lagos(), day = y * 400 + m * 31 + d;
  const dry = m === 12 || m <= 2;          // harmattan season
  if (dry) return hash(day) < .6 && h >= 5 && h < 16 ? { kind: "harmattan", label: "Harmattan haze", icon: "🌫️" } : { kind: "clear", label: "Clear", icon: "☀️" };
  const rainyDay = hash(day) < (m >= 4 && m <= 10 ? .45 : .2);
  const start = 12 + Math.floor(hash(day + 7) * 6);  // rain window of ~3 hours
  return rainyDay && h >= start && h < start + 3 ? { kind: "rain", label: "Rain", icon: "🌧️" } : { kind: "clear", label: "Clear", icon: "☀️" };
}
