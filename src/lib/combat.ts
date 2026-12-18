// Fist fighting (no weapons): punch, hit reaction, knock-out and revive. Client-side state, with hits sent to the victim over the live-world channel.
import { useSyncExternalStore } from "react";
import { remoteBodies, sendHit } from "@/lib/liveWorld";
import { addProgress } from "@/lib/missions";
import { playerEmergencyKnockout } from "@/lib/playerEmergency";

export const PUNCH_MS = 560, HIT_MS = 480, KO_MS = 10000, REGEN_AFTER_MS = 9000, PUNCH_REACH = 2.1;
export const combat = { hp: 100, ko: false, punchAt: 0, punchKind: "punch" as "punch" | "jab", resolved: true, hitAt: 0, koAt: 0, hurtAt: 0, lastPunchAt: 0, jumpAt: 0, rollAt: 0, stamina: 100, tired: false, carHp: 100, crashAt: 0, chain: 0, ver: 0, shake: 0 };
const subs = new Set<() => void>();
const emit = () => { combat.ver++; subs.forEach(f => f()); };
let lastEmit = 0;
const later = (ms: number) => { window.setTimeout(emit, ms + 30); };
export function useCombat() { return useSyncExternalStore(f => { subs.add(f); return () => { subs.delete(f); }; }, () => combat.ver, () => 0); }

/** Animation to play right now (own avatar and what other players see), or null. */
export const JUMP_MS = 700, ROLL_MS = 720;
export function combatAnim(now = performance.now()): "punch" | "jab" | "hit" | "die" | "roll" | "jump" | null {
  if (combat.ko) return "die";
  if (now - combat.rollAt < ROLL_MS) return "roll";
  if (now - combat.jumpAt < JUMP_MS) return "jump";
  if (now - combat.hitAt < HIT_MS) return "hit";
  if (now - combat.punchAt < PUNCH_MS) return combat.punchKind;
  return null;
}
/** True while the player can't walk (punching, staggering, knocked out). */
export function combatLocked(now = performance.now()) { return combat.ko || now - combat.hitAt < HIT_MS || now - combat.punchAt < PUNCH_MS * .7 || now - combat.rollAt < ROLL_MS; }
/** Height of the current hop (metres). */
export function jumpOffset(now = performance.now()) { const t = (now - combat.jumpAt) / JUMP_MS; return t >= 0 && t < 1 ? 1.15 * Math.sin(Math.PI * t) : 0; }
/** Forward dash speed while rolling (m/s), 0 otherwise. */
export function rollSpeed(now = performance.now()) { const t = (now - combat.rollAt) / ROLL_MS; return t >= 0 && t < 1 ? 6.2 * (1 - t * .6) : 0; }
export function startJump() { const n = performance.now(); if (combat.ko || n - combat.jumpAt < JUMP_MS || n - combat.rollAt < ROLL_MS) return; combat.jumpAt = n; addProgress("moves", 1); emit(); later(JUMP_MS); }
export function startRoll() { const n = performance.now(); if (combat.ko || n - combat.rollAt < ROLL_MS + 250 || n - combat.hitAt < HIT_MS) return; combat.rollAt = n; addProgress("moves", 1); emit(); later(ROLL_MS); }

export function startPunch(): boolean {
  const now = performance.now();
  if (combat.ko || now - combat.hitAt < HIT_MS || now - combat.punchAt < PUNCH_MS * .8) return false;
  combat.chain = now - combat.lastPunchAt < 900 ? combat.chain + 1 : 0;
  combat.punchKind = combat.chain % 2 ? "punch" : "jab";
  combat.punchAt = now; combat.lastPunchAt = now; combat.resolved = false;
  emit(); later(PUNCH_MS);
  return true;
}
/** Called every frame by the scene: lands the punch ~0.2 s in, regenerates, revives. */
/** Sprint stamina: drains while sprinting, recovers otherwise; at zero you are winded until it refills a bit. */
export function tickStamina(sprinting: boolean, dt: number) {
  const before = Math.round(combat.stamina);
  if (sprinting && !combat.tired) combat.stamina = Math.max(0, combat.stamina - 16 * dt);
  else combat.stamina = Math.min(100, combat.stamina + (combat.tired ? 9 : 16) * dt);
  if (combat.stamina <= 0 && !combat.tired) combat.tired = true;
  if (combat.tired && combat.stamina >= 30) combat.tired = false;
  if (Math.round(combat.stamina) !== before && (Math.round(combat.stamina) % 4 === 0 || combat.tired)) emit();
}
export function tickCombat(me: { x: number; z: number; yaw: number }, selfId: string, dt = .016, now = performance.now()) {
  if (!combat.ko && combat.hp < 100 && now - combat.hurtAt > REGEN_AFTER_MS) { combat.hp = Math.min(100, combat.hp + 3 * dt); if (now - lastEmit > 500) { lastEmit = now; emit(); } }
  if (!combat.resolved && now - combat.punchAt > 200) {
    combat.resolved = true;
    const fx = Math.sin(me.yaw), fz = Math.cos(me.yaw);
    let best: string | null = null, bd = 1e9;
    for (const b of remoteBodies()) {
      if (b.id === selfId || b.drv) continue;
      const dx = b.x - me.x, dz = b.z - me.z, d = Math.hypot(dx, dz);
      if (d > PUNCH_REACH || d < .01) continue;
      if ((dx * fx + dz * fz) / d < .3) continue;
      if (d < bd) { bd = d; best = b.id; }
    }
    if (best) addProgress("punches", 1);
    if (best) sendHit({ from: selfId, to: best, dmg: combat.punchKind === "punch" ? 12 : 8, x: me.x, z: me.z });
  }
}
/** Someone hit us. */
export function receiveHit(dmg: number, position?: { x: number; z: number; city?: string }) {
  if (combat.ko) return;
  const now = performance.now();
  combat.hp = Math.max(0, combat.hp - dmg); combat.hitAt = now; combat.hurtAt = now; combat.shake = now;
  if (combat.hp <= 0) { combat.ko = true; combat.koAt = now; void playerEmergencyKnockout(Number(position?.x ?? 0), Number(position?.z ?? 0), String(position?.city ?? "michael_city")).catch(error => console.warn("Could not persist knockout state.", error)); }
  emit(); later(HIT_MS);
}

/** Car hit something at speed v (m/s). Dents the car, shakes the camera, hurts the driver when it is a hard hit. */
export function crashCar(v: number) {
  const now = performance.now();
  if (now - combat.crashAt < 600) return;
  combat.crashAt = now; combat.shake = now;
  combat.carHp = Math.max(0, combat.carHp - v * 1.6);
  if (v > 13 && !combat.ko) { combat.hp = Math.max(1, combat.hp - (v - 13) * 1.5); combat.hurtAt = now; }
  emit();
}
export function repairCar() { combat.carHp = 100; emit(); }

/** Restore the local scene after the server confirms a rescue or respawn. */
export function finishKnockout(health: number) { combat.ko = false; combat.hp = Math.max(1, Math.min(100, Number(health) || 25)); combat.koAt = 0; combat.hurtAt = 0; emit(); }
/** Re-enter the knocked-out pose after reconnecting while an emergency is still active. */
export function resumeKnockout() { if (!combat.ko) { combat.ko = true; combat.hp = 0; combat.koAt = performance.now(); emit(); } }
