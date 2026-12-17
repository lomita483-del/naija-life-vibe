import { supabase } from "@/integrations/supabase/client";
import { syncServerClock } from "@/lib/serverClock";

/**
 * Live multiplayer for one city.
 *
 * - PRESENCE says who is in the city (identity + look). It is tracked once on join and again only when the look or place
 *   changes, because Supabase rate-limits presence updates hard (the old 2-3 updates/second flooded it and every
 *   client ended up with an empty roster: "0 here").
 * - BROADCAST carries movement (position, heading, speed, emote, vehicle) about 6 times a second, and a slow heartbeat
 *   while standing still. Receivers interpolate between the samples a little in the past, so remote players move
 *   smoothly instead of jumping.
 */
export type LiveIdentity = {
  user_id: string; username: string; display_name: string; avatar: string; location_id: string;
  gender?: string; skin_tone?: string; hair_style?: string; hair_color?: string; shirt_color?: string; outfit_style?: string;
  health: number; energy: number;
};
export type LivePose = { x: number; z: number; yaw: number; sp: number; drv: boolean; vm: string; an: string; rd?: string };
/** Ride sharing: a driver invites a player on foot; the player accepts and sits in the car until they get out. */
export type RideMsg = { type: "invite" | "accept" | "decline" | "leave"; from: string; to: string; name?: string };
const rideSubs = new Set<(m: RideMsg) => void>();
let rideSend: ((m: RideMsg) => void) | null = null;
export function sendRide(m: RideMsg) { rideSend?.(m); }
export function onRide(fn: (m: RideMsg) => void) { rideSubs.add(fn); return () => { rideSubs.delete(fn); }; }
/** Fist fight hit: the attacker tells the victim's client. */
export type HitMsg = { from: string; to: string; dmg: number; x: number; z: number };
const hitSubs = new Set<(m: HitMsg) => void>();
let hitSend: ((m: HitMsg) => void) | null = null;
export function sendHit(m: HitMsg) { hitSend?.(m); }
export function onHit(fn: (m: HitMsg) => void) { hitSubs.add(fn); return () => { hitSubs.delete(fn); }; }
/** Where every other player is right now (for punch hit tests). */
export function remoteBodies(): { id: string; x: number; z: number; drv: boolean }[] {
  const out: { id: string; x: number; z: number; drv: boolean }[] = [];
  peers.forEach((_p, id) => { const s = sampleRemote(id); if (s && s.live) out.push({ id, x: s.x, z: s.z, drv: s.drv }); });
  return out;
}
type Sample = LivePose & { at: number };
type Peer = { ident: LiveIdentity; samples: Sample[] };

const SEND_MOVING_MS = 160, SEND_IDLE_MS = 1500, STALE_MS = 9000, DELAY_MS = 170;
const peers = new Map<string, Peer>();
/** Latest interpolated state of every remote player, by user id. Read every frame by the 3D scene. */
export function sampleRemote(id: string, fallback?: { x: number; z: number; yaw: number }): (LivePose & { live: boolean }) | null {
  const p = peers.get(id), now = performance.now() - DELAY_MS;
  if (!p || !p.samples.length) return fallback ? { x: fallback.x, z: fallback.z, yaw: fallback.yaw, sp: 0, drv: false, vm: "", an: "", rd: "", live: false } : null;
  const s = p.samples;
  let a = s[0]!, b = s[s.length - 1]!;
  if (now >= b.at) { // newer than every sample: extrapolate a little along the last velocity, never for long
    const prev = s.length > 1 ? s[s.length - 2]! : null, dt = prev ? Math.max(.05, (b.at - prev.at) / 1000) : 0;
    const e = Math.min(.25, (now - b.at) / 1000);
    const vx = prev && dt ? (b.x - prev.x) / dt : 0, vz = prev && dt ? (b.z - prev.z) / dt : 0;
    return { ...b, x: b.x + vx * e, z: b.z + vz * e, live: true };
  }
  for (let i = 0; i < s.length - 1; i++) { if (s[i]!.at <= now && now <= s[i + 1]!.at) { a = s[i]!; b = s[i + 1]!; break; } if (now < s[0]!.at) { a = b = s[0]!; } }
  if (a === b) return { ...a, live: true };
  const k = (now - a.at) / Math.max(1, b.at - a.at);
  let dy = ((b.yaw - a.yaw + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
  return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, yaw: a.yaw + dy * k, sp: a.sp + (b.sp - a.sp) * k, drv: b.drv, vm: b.vm, an: b.an, rd: b.rd ?? "", live: true };
}

export type LiveSelf = { id: string; identity: () => LiveIdentity; pose: () => LivePose };

/** Join the live room of a city. Returns a function that leaves it. `onRoster` gets the identities of everyone else. */
export function joinLiveWorld(cityId: string, self: LiveSelf, onRoster: (r: LiveIdentity[]) => void): () => void {
  let alive = true;
  void syncServerClock();
  const clockTimer = window.setInterval(() => { void syncServerClock(); }, 300000);
  const channel = supabase.channel("live-world:" + cityId, { config: { broadcast: { self: false, ack: false }, presence: { key: self.id } } });
  let lastIdent = "", lastTrack = 0, joined = false;

  const pushRoster = () => {
    const state = channel.presenceState() as Record<string, any[]>, out: LiveIdentity[] = [], seen = new Set<string>();
    for (const [key, rows] of Object.entries(state)) {
      if (key === self.id) continue;
      const row = rows[rows.length - 1]; if (!row) continue;
      const ident = row as LiveIdentity; ident.user_id = String(ident.user_id ?? key); seen.add(ident.user_id);
      const cur = peers.get(ident.user_id); if (cur) cur.ident = ident; else peers.set(ident.user_id, { ident, samples: [] });
      out.push(ident);
    }
    for (const id of [...peers.keys()]) if (!seen.has(id)) peers.delete(id);
    onRoster(out);
  };
  channel.on("presence", { event: "sync" }, pushRoster);
  channel.on("presence", { event: "leave" }, ({ key }: { key: string }) => { peers.delete(String(key)); });
  channel.on("broadcast", { event: "pos" }, ({ payload }: { payload: any }) => {
    const id = String(payload?.id ?? ""); if (!id || id === self.id) return;
    const peer = peers.get(id); if (!peer) return;                  // identity arrives through presence first
    // Realtime broadcasts are client supplied. Reject malformed or implausible poses
    // before they reach the 3D scene, and bound optional strings to keep payloads small.
    const x = Number(payload?.x), z = Number(payload?.z), yaw = Number(payload?.yaw), speed = Number(payload?.sp ?? 0);
    if (![x, z, yaw, speed].every(Number.isFinite) || Math.abs(x) > 5000 || Math.abs(z) > 5000 || Math.abs(yaw) > Math.PI * 4 || speed < 0 || speed > 100) return;
    const at = performance.now(), s = peer.samples;
    s.push({ x, z, yaw, sp: speed, drv: payload?.drv === true, vm: String(payload?.vm ?? "").slice(0, 48), an: String(payload?.an ?? "").slice(0, 48), rd: String(payload?.rd ?? "").slice(0, 48), at });
    while (s.length > 8) s.shift();
  });

  channel.on("broadcast", { event: "ride" }, ({ payload }: { payload: any }) => { if (payload && String(payload.to) === self.id) rideSubs.forEach(f => f(payload as RideMsg)); });
  channel.on("broadcast", { event: "hit" }, ({ payload }: { payload: any }) => { if (payload && String(payload.to) === self.id && Number(payload.dmg) > 0 && Number(payload.dmg) <= 25) hitSubs.forEach(f => f(payload as HitMsg)); });
  hitSend = m => { void channel.send({ type: "broadcast", event: "hit", payload: m }); };
  rideSend = m => { void channel.send({ type: "broadcast", event: "ride", payload: m }); };

  const track = async (force = false) => {
    if (!alive || !joined) return;
    const ident = self.identity(), key = JSON.stringify(ident), now = Date.now();
    if (!force && key === lastIdent) return;
    if (!force && now - lastTrack < 4000) return;                  // presence is rate-limited: at most one update every few seconds
    try {
      const status = await channel.track(ident);
      if (status !== "ok") return;
      // Only mark the identity as published after Supabase confirms the track call.
      // Otherwise an intermittent Realtime failure would suppress retries forever
      // until the player's identity changed.
      lastIdent = key;
      lastTrack = Date.now();
    } catch {
      // Leave lastIdent/lastTrack unchanged so the next heartbeat retries.
    }
  };

  channel.subscribe(status => { if (status === "SUBSCRIBED") { joined = true; void track(true); } });

  let lastPose = "", lastSent = 0;
  const heartbeat = () => {
    if (!alive || !joined) return;
    void track();
    const p = self.pose(), key = [p.x.toFixed(2), p.z.toFixed(2), p.yaw.toFixed(2), p.drv, p.an].join(), now = performance.now();
    const moving = key !== lastPose;
    if (moving ? now - lastSent < SEND_MOVING_MS - 10 : now - lastSent < SEND_IDLE_MS) return;
    lastPose = key; lastSent = now;
    void channel.send({ type: "broadcast", event: "pos", payload: { id: self.id, x: +p.x.toFixed(2), z: +p.z.toFixed(2), yaw: +p.yaw.toFixed(3), sp: +p.sp.toFixed(2), drv: p.drv, vm: p.vm, an: p.an, rd: p.rd ?? "" } });
  };
  let timer = 0;
  const syncHeartbeatRate = () => {
    if (timer) window.clearInterval(timer);
    timer = window.setInterval(heartbeat, document.visibilityState === "visible" ? 100 : 1000);
  };
  syncHeartbeatRate();
  document.addEventListener("visibilitychange", syncHeartbeatRate);
  // Keep the responsive 160ms movement cadence in the foreground; idle/background
  // tabs use a slower heartbeat to reduce needless timer wakeups and battery use.
  // drop peers that stopped sending (closed the app without leaving cleanly)
  const sweep = window.setInterval(() => { const now = performance.now(); let changed = false; peers.forEach((p, id) => { const last = p.samples[p.samples.length - 1]; if (last && now - last.at > STALE_MS && !(channel.presenceState() as any)[id]) { peers.delete(id); changed = true; } }); if (changed) pushRoster(); }, 4000);

  return () => { rideSend = null; hitSend = null; alive = false; document.removeEventListener("visibilitychange", syncHeartbeatRate); window.clearInterval(timer); window.clearInterval(sweep); window.clearInterval(clockTimer); void supabase.removeChannel(channel); peers.clear(); onRoster([]); };
}
