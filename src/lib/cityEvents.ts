/** Recurring city meet-up times (Lagos time). Used by the newcomer guide as a calendar; they are social meet-up slots, not server-run events. */
export type CityEvent = { id: string; icon: string; title: string; where: string; days: number[]; from: number; to: number };
export const CITY_EVENTS: CityEvent[] = [
  { id: "sunset", icon: "🌅", title: "Beach sunset meet-up", where: "Beach", days: [0, 1, 2, 3, 4, 5, 6], from: 17.5, to: 19.5 },
  { id: "square", icon: "🥁", title: "Village cultural square", where: "Village Gathering", days: [0, 6], from: 16, to: 19 },
  { id: "match", icon: "⚽", title: "Stadium match night", where: "Stadium", days: [5], from: 19, to: 22 },
];
function lagosNow(): { day: number; hour: number } {
  const p = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Lagos", weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(new Date());
  const get = (t: string) => p.find(x => x.type === t)?.value ?? "";
  const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
  return { day: Math.max(0, day), hour: (Number(get("hour")) % 24) + Number(get("minute")) / 60 };
}
const fmt = (h: number) => { const hh = Math.floor(h), mm = Math.round((h - hh) * 60); const ap = hh >= 12 ? "pm" : "am"; return ((hh + 11) % 12 + 1) + (mm ? ":" + String(mm).padStart(2, "0") : "") + ap; };
/** Events on now, plus the next one starting today or in the next days. */
export function cityEventsNow(): { live: CityEvent[]; next: { ev: CityEvent; when: string } | null } {
  const { day, hour } = lagosNow();
  const live = CITY_EVENTS.filter(e => e.days.includes(day) && hour >= e.from && hour < e.to);
  const names = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  let best: { ev: CityEvent; when: string; t: number } | null = null;
  for (const ev of CITY_EVENTS) for (let k = 0; k < 7; k++) {
    const d = (day + k) % 7; if (!ev.days.includes(d)) continue;
    if (k === 0 && hour >= ev.from) continue;
    const t = k * 24 + ev.from - hour;
    if (!best || t < best.t) best = { ev, t, when: (k === 0 ? "Today " : k === 1 ? "Tomorrow " : names[d] + " ") + fmt(ev.from) };
  }
  return { live, next: best ? { ev: best.ev, when: best.when } : null };
}
export { fmt as fmtHour };
