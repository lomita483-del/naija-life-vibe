/**
 * Levels shown on player name tags.
 *
 * - The top-left HUD publishes the local player's level (saved level, or derived from skills) with setMyLevel.
 * - The live world publishes levels other players announce with setRemoteLevels.
 * - A name tag asks for a level by the name it displays with levelFor.
 *
 * Levels are display-only. Nothing in the game trusts them for rewards, permissions or money.
 */
let myLevel = 1;
let myKey = "";
let remote = new Map<string, number>();

const keyOf = (name: string) => name.trim().toLowerCase();
const cleanLevel = (n: unknown) => {
  const v = Math.floor(Number(n));
  return Number.isFinite(v) && v > 0 && v < 1000 ? v : null;
};

/** The local player's own level and the name their tag shows. */
export function setMyLevel(level: number, name: string) {
  const v = cleanLevel(level);
  if (v !== null) myLevel = v;
  myKey = keyOf(name);
}
export function getMyLevel() {
  return myLevel;
}

/** Levels announced by other players in the city, keyed by every name their tag could show. */
export function setRemoteLevels(rows: { names: (string | undefined)[]; level: unknown }[]) {
  const next = new Map<string, number>();
  for (const row of rows) {
    const v = cleanLevel(row.level);
    if (v === null) continue;
    for (const name of row.names) {
      if (name && keyOf(name)) next.set(keyOf(name), v);
    }
  }
  remote = next;
}

/** Level for a displayed name, or null when it is not known (the tag then shows no level circle). */
export function levelFor(name: string): number | null {
  const key = keyOf(name);
  if (!key) return null;
  if (key === myKey) return myLevel;
  return remote.get(key) ?? null;
}
