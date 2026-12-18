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
 * - IDENTITY ALSO TRAVELS BY BROADCAST ("hello" / "who"). Presence can be late, rate-limited or lost, and a player whose
 *   presence never arrives used to be invisible forever because their positions were dropped. Now a joining client asks
 *   everyone to introduce themselves, every client re-introduces itself every few seconds, and a position from an
 *   unknown player creates that player straight away. Presence and broadcast identity are merged into one roster.
 * - A presence "leave" only removes a player who is really gone: re-tracking a look change also fires "leave" for the
 *   old presence entry, and that used to wipe the player (and their movement samples) for a moment.
 * - If the channel errors, times out or closes, the client rebuilds it with a growing delay, and also re-joins when the
 *   tab comes back to the foreground or the network returns.
 */
export type LiveIdentity = {
  user_id: string; username: string; display_name: string; avatar: string; location_id: string;
  gender?: string; skin_tone?: string; hair_style?: string; hair_color?: string; shirt_color?: string; outfit_style?: string;
  health: number; energy: number; level?: number;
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
type Peer = { ident: LiveIdentity; samples: Sample[]; seen: number };

const SEND_MOVING_MS = 160, SEND_IDLE_MS = 1500, STALE_MS = 9000, DELAY_MS = 170, WHO_EVERY_MS = 6000, HELLO_MIN_GAP_MS = 2500;
const peers = new Map<string, Peer>();
/** Cheap counters for debugging "why do I see 0 players": window.__liveWorld in the browser console. */
export const liveStats = { status: "idle", joined: false, presence: 0, peers: 0, posIn: 0, whoIn: 0, helloIn: 0, reconnects: 0, lastPosAt: 0 };
if (typeof window !== "undefined") (window as any).__liveWorld = liveStats;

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

/** Realtime payloads are client supplied: keep only known fields, bound their size and clamp numbers. */
function cleanIdent(raw: any, id: string): LiveIdentity {
  const str = (v: unknown, n = 48) => (typeof v === "string" ? v.slice(0, n) : undefined);
  const pct = (v: unknown) => (Number.isFinite(Number(v)) ? Math.max(0, Math.min(100, Number(v))) : 100);
  const r = raw && typeof raw === "object" ? raw : {};
  const out: Record<string, unknown> = {
    user_id: id,
    username: str(r.username) ?? "player",
    display_name: str(r.display_name) ?? str(r.username) ?? "Player",
    avatar: str(r.avatar, 200) ?? "",
    location_id: str(r.location_id, 64) ?? "",
    health: pct(r.health),
    energy: pct(r.energy),
    level: Number.isFinite(Number(r.level)) ? Math.max(1, Math.min(999, Math.floor(Number(r.level)))) : 1,
  };
  for (const k of ["gender", "skin_tone", "hair_style", "hair_color", "shirt_color", "outfit_style"]) { const v = str(r[k]); if (v !== undefined) out[k] = v; }
  return out as unknown as LiveIdentity;
}

type Chan = ReturnType<typeof supabase.channel>;

/** Join the live room of a city. Returns a function that leaves it. `onRoster` gets the identities of everyone else. */
export function joinLiveWorld(cityId: string, self: LiveSelf, onRoster: (r: LiveIdentity[]) => void): () => void {
  let alive = true, joined = false, channel: Chan | null = null;
  let lastIdent = "", lastTrack = 0, lastHello = 0, lastWho = 0, retries = 0, reconnectTimer = 0, rosterTimer = 0, lastPose = "", lastSent = 0;
  peers.clear();
  void syncServerClock();
  const clockTimer = window.setInterval(() => { void syncServerClock(); }, 300000);

  const send = (event: string, payload: unknown) => {
    const ch = channel; if (!ch || !joined) return;
    try { void Promise.resolve(ch.send({ type: "broadcast", event, payload })).catch(() => {}); } catch { /* retried by the next heartbeat */ }
  };

  const pushRoster = () => {
    rosterTimer = 0;
    if (!alive) return;
    const out: LiveIdentity[] = [];
    peers.forEach(p => out.push(p.ident));
    liveStats.peers = out.length;
    onRoster(out);
  };
  /** Roster updates are coalesced so a burst of joins does not re-render the map dozens of times. */
  const scheduleRoster = (now = false) => {
    if (now) { if (rosterTimer) window.clearTimeout(rosterTimer); pushRoster(); return; }
    if (!rosterTimer) rosterTimer = window.setTimeout(pushRoster, 200);
  };

  const upsert = (id: string, ident: LiveIdentity) => {
    const cur = peers.get(id);
    if (cur) { cur.ident = ident; cur.seen = performance.now(); return false; }
    peers.set(id, { ident, samples: [], seen: performance.now() });
    return true;
  };

  const sendHello = () => { const t = performance.now(); if (t - lastHello < HELLO_MIN_GAP_MS) return; lastHello = t; send("hello", { id: self.id }); };
  const sendWho = () => { lastWho = performance.now(); send("who", { id: self.id, ident: self.identity() }); };

  const syncPresence = (ch: Chan) => {
    const state = ch.presenceState() as Record<string, any[]>, keys = new Set<string>();
    let changed = false;
    for (const [key, rows] of Object.entries(state)) {
      if (key === self.id) continue;
      const row = rows[rows.length - 1]; if (!row) continue;
      const id = String(row.user_id ?? key);
      keys.add(id);
      if (upsert(id, cleanIdent(row, id))) changed = true;
    }
    liveStats.presence = keys.size;
    // someone who left presence AND stopped broadcasting is gone; someone still broadcasting stays even if presence is late
    const now = performance.now();
    for (const [id, p] of [...peers]) if (!keys.has(id) && now - p.seen > STALE_MS) { peers.delete(id); changed = true; }
    scheduleRoster(changed);
  };

  const track = async (force = false) => {
    const ch = channel;
    if (!alive || !joined || !ch) return;
    const ident = self.identity(), key = JSON.stringify(ident), now = Date.now();
    if (!force && key === lastIdent) return;
    if (!force && now - lastTrack < 4000) return;                  // presence is rate-limited: at most one update every few seconds
    try {
      await ch.track(ident);
      // Only mark the identity as published after Supabase confirms the track call.
      lastIdent = key;
      lastTrack = Date.now();
    } catch {
      // Leave lastIdent/lastTrack unchanged so the next heartbeat retries.
    }
  };

  const scheduleReconnect = (delay?: number) => {
    if (!alive || reconnectTimer) return;
    const wait = delay ?? Math.min(15000, 1000 * 2 ** Math.min(4, retries++));
    reconnectTimer = window.setTimeout(() => { reconnectTimer = 0; liveStats.reconnects++; void connect(); }, wait);
  };

  const connect = async () => {
    if (!alive) return;
    joined = false;
    // never build a second channel on a topic that still exists: supabase-js would hand back the old, already subscribed one
    const topic = "realtime:live-world:" + cityId;
    for (const old of supabase.getChannels().filter(c => c.topic === topic)) { try { await supabase.removeChannel(old); } catch { /* already gone */ } }
    if (!alive) return;
    const ch = supabase.channel("live-world:" + cityId, { config: { broadcast: { self: false, ack: false }, presence: { key: self.id } } });
    channel = ch;
    lastIdent = ""; lastTrack = 0;

    ch.on("presence", { event: "sync" }, () => { if (ch === channel) syncPresence(ch); });
    // Re-tracking a look change fires "leave" for the old presence entry first: only drop the player if no entry is left.
    ch.on("presence", { event: "leave" }, ({ key }: { key: string }) => {
      if (ch !== channel) return;
      const id = String(key);
      if ((ch.presenceState() as Record<string, unknown[]>)[id]?.length) return;
      const p = peers.get(id);
      if (p && performance.now() - p.seen > 1500) { peers.delete(id); scheduleRoster(true); }
    });
    ch.on("broadcast", { event: "pos" }, ({ payload }: { payload: any }) => {
      if (ch !== channel) return;
      const id = String(payload?.id ?? ""); if (!id || id === self.id || id.length > 64) return;
      // Realtime broadcasts are client supplied. Reject malformed or implausible poses
      // before they reach the 3D scene, and bound optional strings to keep payloads small.
      const x = Number(payload?.x), z = Number(payload?.z), yaw = Number(payload?.yaw), speed = Number(payload?.sp ?? 0);
      if (![x, z, yaw, speed].every(Number.isFinite) || Math.abs(x) > 5000 || Math.abs(z) > 5000 || Math.abs(yaw) > Math.PI * 4 || speed < 0 || speed > 100) return;
      let peer = peers.get(id);
      if (!peer) { // identity has not arrived yet: show the player now and ask everyone to introduce themselves
        peer = { ident: cleanIdent({}, id), samples: [], seen: performance.now() };
        peers.set(id, peer); scheduleRoster(true); sendHello();
      }
      const at = performance.now(), s = peer.samples;
      peer.seen = at; liveStats.posIn++; liveStats.lastPosAt = Date.now();
      s.push({ x, z, yaw, sp: speed, drv: payload?.drv === true, vm: String(payload?.vm ?? "").slice(0, 48), an: String(payload?.an ?? "").slice(0, 48), rd: String(payload?.rd ?? "").slice(0, 48), at });
      while (s.length > 8) s.shift();
    });
    ch.on("broadcast", { event: "who" }, ({ payload }: { payload: any }) => {
      if (ch !== channel) return;
      const id = String(payload?.id ?? ""); if (!id || id === self.id || id.length > 64) return;
      liveStats.whoIn++;
      if (upsert(id, cleanIdent(payload?.ident, id))) scheduleRoster(true); else scheduleRoster();
    });
    ch.on("broadcast", { event: "hello" }, ({ payload }: { payload: any }) => {
      if (ch !== channel) return;
      const id = String(payload?.id ?? ""); if (!id || id === self.id) return;
      liveStats.helloIn++;
      window.setTimeout(() => { if (alive && ch === channel) sendWho(); }, 40 + Math.random() * 360);   // spread the answers out
    });
    ch.on("broadcast", { event: "ride" }, ({ payload }: { payload: any }) => { if (payload && String(payload.to) === self.id) rideSubs.forEach(f => f(payload as RideMsg)); });
    ch.on("broadcast", { event: "hit" }, ({ payload }: { payload: any }) => { if (payload && String(payload.to) === self.id && Number(payload.dmg) > 0 && Number(payload.dmg) <= 25) hitSubs.forEach(f => f(payload as HitMsg)); });

    ch.subscribe(status => {
      if (!alive || ch !== channel) return;
      liveStats.status = String(status);
      if (status === "SUBSCRIBED") {
        joined = true; liveStats.joined = true; retries = 0;
        void track(true); lastHello = 0; sendHello(); sendWho();
      } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
        joined = false; liveStats.joined = false;
        const dead = channel; channel = null;
        if (dead) void supabase.removeChannel(dead);
        scheduleReconnect();
      }
    });
  };

  hitSend = m => { send("hit", m); };
  rideSend = m => { send("ride", m); };
  void connect();

  const timer = window.setInterval(() => {
    if (!alive || !joined) return;
    void track();
    const now = performance.now();
    if (now - lastWho > WHO_EVERY_MS) sendWho();                  // keeps late joiners and lost presence entries healthy
    const p = self.pose(), key = [p.x.toFixed(2), p.z.toFixed(2), p.yaw.toFixed(2), p.drv, p.an].join();
    const moving = key !== lastPose;
    if (moving ? now - lastSent < SEND_MOVING_MS - 10 : now - lastSent < SEND_IDLE_MS) return;
    lastPose = key; lastSent = now;
    send("pos", { id: self.id, x: +p.x.toFixed(2), z: +p.z.toFixed(2), yaw: +p.yaw.toFixed(3), sp: +p.sp.toFixed(2), drv: p.drv, vm: p.vm, an: p.an, rd: p.rd ?? "" });
  }, 100);
  // The 100ms heartbeat still supports the 160ms moving-pose send cadence,
  // while reducing idle timer wakeups compared with a 60ms polling loop.
  // drop peers that stopped sending (closed the app without leaving cleanly)
  const sweep = window.setInterval(() => {
    const now = performance.now(); let changed = false;
    const ch = channel, present = ch ? (ch.presenceState() as Record<string, unknown[]>) : {};
    peers.forEach((p, id) => { if (now - p.seen > STALE_MS && !present[id]?.length) { peers.delete(id); changed = true; } });
    if (changed) scheduleRoster(true);
  }, 4000);

  // phones suspend timers and sockets in the background: when the player comes back, re-announce or rebuild the channel
  const wake = () => {
    if (!alive || (typeof document !== "undefined" && document.visibilityState === "hidden")) return;
    if (!joined) { if (reconnectTimer) { window.clearTimeout(reconnectTimer); reconnectTimer = 0; } scheduleReconnect(200); return; }
    void track(true); lastHello = 0; sendHello(); sendWho();
  };
  document.addEventListener("visibilitychange", wake); window.addEventListener("online", wake); window.addEventListener("focus", wake);

  return () => {
    alive = false; joined = false; liveStats.joined = false; liveStats.status = "left";
    rideSend = null; hitSend = null;
    window.clearInterval(timer); window.clearInterval(sweep); window.clearInterval(clockTimer);
    if (reconnectTimer) window.clearTimeout(reconnectTimer);
    if (rosterTimer) window.clearTimeout(rosterTimer);
    document.removeEventListener("visibilitychange", wake); window.removeEventListener("online", wake); window.removeEventListener("focus", wake);
    const ch = channel; channel = null;
    if (ch) void supabase.removeChannel(ch);
    peers.clear(); onRoster([]);
  };
}
