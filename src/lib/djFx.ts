import { useEffect } from "react";
import { supabase as typedSupabase } from "@/integrations/supabase/client";
const supabase: any = typedSupabase;

/** Shared light-show state for the OASIS club floor. The DJ (or an admin) sets it from the DJ panel and every guest in the club follows over a realtime channel.
 *  The beat is tempo-driven (BPM set by the DJ), not analysed from the audio itself. */
export type DjMode = "auto" | "rave" | "calm" | "strobe" | "off";
export const DJ = { mode: "auto" as DjMode, bpm: 124, hue: -1, t0: 0 };
/** 1 on the beat, falling to 0 before the next one. */
export function djBeat(t: number) { const p = ((t - DJ.t0) * DJ.bpm / 60) % 1; return Math.pow(1 - (p < 0 ? p + 1 : p), 3); }
/** Overall light intensity for the mode. */
export const djLevel = () => DJ.mode === "off" ? .12 : DJ.mode === "calm" ? .55 : DJ.mode === "rave" ? 1.25 : 1;
const CH = "nc-dj-lights";
let chan: any = null;
export function djSend(next: Partial<typeof DJ>) {
  Object.assign(DJ, next);
  void chan?.send({ type: "broadcast", event: "dj", payload: { mode: DJ.mode, bpm: DJ.bpm, hue: DJ.hue } });
}
export function useDjSync(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    const c = supabase.channel(CH);
    chan = c;
    c.on("broadcast", { event: "dj" }, ({ payload }: any) => {
      if (payload?.mode) DJ.mode = payload.mode; if (Number.isFinite(payload?.bpm)) DJ.bpm = Math.max(60, Math.min(190, Number(payload.bpm))); if (Number.isFinite(payload?.hue)) DJ.hue = Number(payload.hue);
    });
    c.subscribe();
    return () => { chan = null; void supabase.removeChannel(c); };
  }, [enabled]);
}

/** Elevator sounds: a soft hum while moving and a two-tone chime on arrival. Pure Web Audio, no files. */
let ctx: AudioContext | null = null;
function ac() { try { const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext; if (!AC) return null; ctx = ctx ?? new AC(); void ctx.resume(); return ctx; } catch { return null; } }
export function liftDing(up = true) {
  const a = ac(); if (!a) return; const t = a.currentTime;
  [up ? [880, 1175] : [1175, 880]].forEach(([f1, f2]) => [f1!, f2!].forEach((f, i) => {
    const o = a.createOscillator(), g = a.createGain(); o.type = "sine"; o.frequency.value = f; o.connect(g); g.connect(a.destination);
    g.gain.setValueAtTime(0, t + i * .28); g.gain.linearRampToValueAtTime(.22, t + i * .28 + .02); g.gain.exponentialRampToValueAtTime(.0005, t + i * .28 + 1.1); o.start(t + i * .28); o.stop(t + i * .28 + 1.2);
  }));
}
export function liftHum(sec = 1.8) {
  const a = ac(); if (!a) return; const t = a.currentTime;
  const o = a.createOscillator(), o2 = a.createOscillator(), g = a.createGain(), lp = a.createBiquadFilter();
  o.type = "sawtooth"; o2.type = "sine"; o.frequency.value = 62; o2.frequency.value = 93; lp.type = "lowpass"; lp.frequency.value = 220;
  o.connect(lp); o2.connect(lp); lp.connect(g); g.connect(a.destination);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.09, t + .3); g.gain.linearRampToValueAtTime(.09, t + sec - .3); g.gain.linearRampToValueAtTime(0, t + sec);
  o.start(t); o2.start(t); o.stop(t + sec + .1); o2.stop(t + sec + .1);
}
