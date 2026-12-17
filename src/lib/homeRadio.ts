// Tiny generated radio: no streams, no downloads. Each station is a looping synthesized beat.
export type Station = { id: string; name: string; icon: string; bpm: number; root: number; scale: number[]; kick: number[]; hat: number[]; wave: OscillatorType };
export const STATIONS: Station[] = [
  { id: "afro", name: "Afrobeat Vibes", icon: "🥁", bpm: 104, root: 110, scale: [0, 3, 5, 7, 10], kick: [0, 6, 10], hat: [2, 4, 6, 8, 10, 12, 14], wave: "triangle" },
  { id: "chill", name: "Chill Lounge", icon: "🌙", bpm: 76, root: 98, scale: [0, 4, 7, 11], kick: [0, 8], hat: [4, 12], wave: "sine" },
  { id: "amapiano", name: "Amapiano Night", icon: "🎹", bpm: 112, root: 82.4, scale: [0, 3, 7, 10], kick: [0, 4, 8, 12], hat: [2, 6, 10, 14], wave: "square" },
];
let ctx: AudioContext | null = null, timer: number | null = null, cur: string | null = null, step = 0;
const subs = new Set<() => void>();
export const radioNow = () => cur;
export const onRadio = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
const emit = () => subs.forEach(f => f());
function tone(c: AudioContext, t: number, f: number, d: number, type: OscillatorType, v: number) {
  const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f;
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(c.destination); o.start(t); o.stop(t + d + .02);
}
function tick(s: Station) {
  if (!ctx) return; const t = ctx.currentTime + .05, i = step % 16;
  if (s.kick.includes(i)) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(40, t + .15); g.gain.setValueAtTime(.5, t); g.gain.exponentialRampToValueAtTime(.001, t + .18); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + .2); }
  if (s.hat.includes(i)) tone(ctx, t, 6000 + (i % 3) * 400, .04, "square", .03);
  if (i % 4 === 0) tone(ctx, t, s.root * (i % 8 === 0 ? 1 : 1.5), .35, "sine", .22);
  if (i % 2 === 0) { const deg = s.scale[(step * 7 + (step >> 3)) % s.scale.length]!; tone(ctx, t, s.root * 4 * Math.pow(2, deg / 12), .22, s.wave, .05); }
  step++;
}
export function playStation(id: string | null) {
  if (timer != null) { window.clearInterval(timer); timer = null; }
  cur = null; step = 0;
  const s = STATIONS.find(x => x.id === id);
  if (s) {
    try { ctx = ctx ?? new (window.AudioContext || (window as any).webkitAudioContext)(); void ctx.resume(); } catch { emit(); return; }
    cur = s.id; timer = window.setInterval(() => tick(s), 60000 / s.bpm / 4);
  }
  emit();
}
