import { useCallback, useEffect, useRef, useState } from "react";
import { supabase as typedSupabase } from "@/integrations/supabase/client";
const supabase: any = typedSupabase;

async function call<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(fn, args ?? {});
  if (error) throw new Error(error.message || "Request failed");
  return data as T;
}
export type ClubEvent = { id: string; kind: "spray" | "bottle" | "drink" | "showdown"; player_id: string; player_name: string; target_id: string | null; target_name: string | null; amount: number; item: string | null; tier: number; x: number | null; z: number | null; show_at: string; ends_at: string };
export type Showdown = { id: string; status: "pending" | "active"; challenger: string; opponent: string; challenger_id: string; opponent_id: string; votes_c: number; votes_o: number; ends_at: string | null };
export type ClubFeed = { server_now: string; cooldown: number; events: ClubEvent[]; showdown: Showdown | null };
export type Bottle = { id: string; name: string; price: number; tier: number; icon: string };
export type Track = { id: string; title: string; url: string };
export type Playlist = { server_now: string; now: { track_id: string | null; started_at: string }; tracks: Track[] };

export const clubSpray = (slug: string, amount: number, target: string | null, x: number, z: number) => call<{ tier: number }>("club_spray", { _slug: slug, _amount: amount, _target: target, _x: x, _z: z });
export const clubOrderBottle = (slug: string, bottle: string, target: string | null, x: number, z: number) => call<{ tier: number }>("club_order_bottle", { _slug: slug, _bottle: bottle, _target: target, _x: x, _z: z });
export const clubBuyDrink = (slug: string, target: string, x: number, z: number) => call<unknown>("club_buy_drink", { _slug: slug, _target: target, _x: x, _z: z });
export const clubBottles = () => call<Bottle[]>("club_bottles_list");
export const clubChallenge = (slug: string, target: string) => call<unknown>("club_showdown_challenge", { _slug: slug, _target: target });
export const clubRespond = (id: string, accept: boolean) => call<void>("club_showdown_respond", { _id: id, _accept: accept });
export const clubVote = (id: string, side: "c" | "o") => call<void>("club_showdown_vote", { _id: id, _side: side });
export const clubPlaylist = () => call<Playlist>("club_playlist");
export const clubNext = (prev: string | null) => call<void>("club_next", { _prev: prev });
export const adminClubAdd = (title: string, url: string, path: string) => call<string>("admin_club_add_track", { _title: title, _url: url, _path: path });
export const adminClubRemove = (id: string) => call<void>("admin_club_remove_track", { _id: id });
export const adminClubPlay = (id: string) => call<void>("admin_club_play", { _id: id });
export async function adminClubUpload(file: File): Promise<void> {
  const safe = file.name.replace(/[^a-zA-Z0-9._-]+/g, "_");
  const path = `${Date.now()}-${safe}`;
  const up = await supabase.storage.from("club-music").upload(path, file, { contentType: file.type || "audio/mpeg", upsert: false });
  if (up.error) throw new Error(up.error.message);
  const { data } = supabase.storage.from("club-music").getPublicUrl(path);
  await adminClubAdd(file.name.replace(/\.[^.]+$/, ""), data.publicUrl as string, path);
}

/** Polls the club feed. `offset` is serverTime - clientTime so every phone shows hype at the same moment. */
export function useClubFeed(slug: string, enabled: boolean) {
  const [feed, setFeed] = useState<ClubFeed | null>(null);
  const offset = useRef(0);
  const last = useRef("");
  const refresh = useCallback(async () => {
    try { const f = await call<ClubFeed>("club_feed", { _slug: slug }); offset.current = new Date(f.server_now).getTime() - Date.now(); const key = JSON.stringify([f.cooldown, f.events.map(e => e.id), f.showdown]); if (key !== last.current) { last.current = key; setFeed(f); } } catch { /* not signed in / offline */ }
  }, [slug]);
  useEffect(() => {
    if (!enabled) return;
    void refresh(); const t = window.setInterval(refresh, 2000);
    return () => window.clearInterval(t);
  }, [enabled, refresh]);
  return { feed, offset, refresh };
}

/** Everyone in the club hears the admin playlist, in sync. */
export function useClubAudio(enabled: boolean, duck = false, gain = 1) {
  const [pl, setPl] = useState<Playlist | null>(null);
  const [muted, setMutedState] = useState(() => { try { return localStorage.getItem("club-muted") === "1"; } catch { return false; } });
  const [blocked, setBlocked] = useState(false);
  const audio = useRef<HTMLAudioElement | null>(null);
  const cur = useRef<string | null>(null);
  const offset = useRef(0);

  const load = useCallback(async () => { try { const p = await clubPlaylist(); offset.current = new Date(p.server_now).getTime() - Date.now(); setPl(p); } catch { /* ignore */ } }, []);
  useEffect(() => { if (!enabled) return; void load(); const t = window.setInterval(load, 5000); return () => window.clearInterval(t); }, [enabled, load]);

  useEffect(() => {
    if (!enabled) return;
    const a = new Audio(); a.preload = "auto"; audio.current = a;
    a.onended = () => { void clubNext(cur.current).then(load); };
    return () => { a.pause(); a.src = ""; audio.current = null; cur.current = null; };
  }, [enabled, load]);

  useEffect(() => {
    const a = audio.current; if (!a || !pl) return;
    a.muted = muted;
    const id = pl.now.track_id, track = pl.tracks.find(t => t.id === id);
    if (!track) { a.pause(); cur.current = null; return; }
    const should = Math.max(0, (Date.now() + offset.current - new Date(pl.now.started_at).getTime()) / 1000);
    if (cur.current !== id) {
      cur.current = id; a.src = track.url;
      a.onloadedmetadata = () => { try { if (isFinite(a.duration) && should < a.duration) a.currentTime = should; } catch { /* ignore */ } };
    } else if (Math.abs(a.currentTime - should) > 4 && isFinite(a.duration) && should < a.duration) { try { a.currentTime = should; } catch { /* ignore */ } }
    if (a.paused) void a.play().then(() => setBlocked(false), () => setBlocked(true));
  }, [pl, muted]);

  const [volume, setVolumeState] = useState(() => { try { const v = Number(localStorage.getItem("club-volume")); return Number.isFinite(v) && localStorage.getItem("club-volume") !== null ? Math.max(0, Math.min(1, v)) : 1; } catch { return 1; } });
  useEffect(() => { const a = audio.current; if (a) a.volume = (duck ? .08 : 1) * volume * gain; }, [duck, pl, volume, gain]);
  const setVolume = (v: number) => { setVolumeState(v); try { localStorage.setItem("club-volume", String(v)); } catch { /* ignore */ } };
  const setMuted = (m: boolean) => { setMutedState(m); try { localStorage.setItem("club-muted", m ? "1" : "0"); } catch { /* ignore */ } };
  const start = () => { void audio.current?.play().then(() => setBlocked(false), () => undefined); };
  const nowTitle = pl?.tracks.find(t => t.id === pl.now.track_id)?.title ?? null;
  return { pl, muted, setMuted, blocked, start, nowTitle, reload: load, volume, setVolume };
}

/** Dark, suspenseful synthesised drone + heartbeat, played while a top-tier bottle hype is on. No audio files needed. */
export function useSuspenseAudio(active: boolean, muted: boolean) {
  useEffect(() => {
    if (!active || muted) return;
    const AC = (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext);
    if (!AC) return;
    let ctx: AudioContext; try { ctx = new AC(); } catch { return; }
    void ctx.resume();
    const master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
    master.gain.linearRampToValueAtTime(.55, ctx.currentTime + 1.5);
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 260; lp.connect(master);
    const oscs: OscillatorNode[] = [];
    const mk = (type: OscillatorType, f: number, to: AudioNode, g: number) => { const o = ctx.createOscillator(), gn = ctx.createGain(); o.type = type; o.frequency.value = f; gn.gain.value = g; o.connect(gn); gn.connect(to); o.start(); oscs.push(o); return o; };
    mk("sawtooth", 55, lp, .5); mk("sawtooth", 58.3, lp, .5); mk("sine", 36, master, .6);
    // eerie tritone whine with slow vibrato
    const whine = mk("sine", 622, master, .035); mk("sine", 880, master, .02);
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = .22; lg.gain.value = 18; lfo.connect(lg); lg.connect(whine.frequency); lfo.start(); oscs.push(lfo);
    const sweep = ctx.createOscillator(), sg = ctx.createGain(); sweep.type = "sine"; sweep.frequency.value = 300; sg.gain.value = .04; sweep.connect(sg); sg.connect(master); sweep.start(); oscs.push(sweep);
    sweep.frequency.linearRampToValueAtTime(1400, ctx.currentTime + 24);
    const beat = () => {
      const t = ctx.currentTime;
      [0, .26].forEach((dt, i) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = 48; g.gain.setValueAtTime(0, t + dt); g.gain.linearRampToValueAtTime(i ? .5 : .8, t + dt + .02); g.gain.exponentialRampToValueAtTime(.001, t + dt + .22); o.connect(g); g.connect(master); o.start(t + dt); o.stop(t + dt + .3); });
    };
    beat(); const hb = window.setInterval(beat, 1100);
    return () => {
      window.clearInterval(hb);
      try { master.gain.cancelScheduledValues(ctx.currentTime); master.gain.setValueAtTime(master.gain.value, ctx.currentTime); master.gain.linearRampToValueAtTime(0, ctx.currentTime + .8); } catch { /* ignore */ }
      window.setTimeout(() => { oscs.forEach(o => { try { o.stop(); } catch { /* ignore */ } }); void ctx.close(); }, 900);
    };
  }, [active, muted]);
}
