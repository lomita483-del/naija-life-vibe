export type InteriorGridBounds = { xMax: number; zMin: number; zMax: number };
export type InteriorCell = [number, number];

/** Interior navigation convention: one world unit is one metre and every cell is 1m × 1m.
 * Integer coordinates are cell centres, so every click destination resolves to a stable tile centre.
 */
export const INTERIOR_TILE_SIZE = 1;
export const snapInteriorCell = (x: number, z: number): InteriorCell => [
  Math.round(x / INTERIOR_TILE_SIZE) * INTERIOR_TILE_SIZE,
  Math.round(z / INTERIOR_TILE_SIZE) * INTERIOR_TILE_SIZE,
];

const keyOf = ([x, z]: InteriorCell) => `${x},${z}`;
const inside = ([x, z]: InteriorCell, b: InteriorGridBounds) =>
  x >= -b.xMax && x <= b.xMax && z >= b.zMin && z <= b.zMax;

/** Deterministic A* on 1m cells. Diagonal corner cutting is forbidden so avatars cannot clip through wall corners. */
export function findInteriorPath(
  startWorld: InteriorCell,
  destinationWorld: InteriorCell,
  blocked: (x: number, z: number) => boolean,
  bounds: InteriorGridBounds,
): InteriorCell[] | null {
  const start = snapInteriorCell(...startWorld);
  const goal = snapInteriorCell(...destinationWorld);
  const walkable = (cell: InteriorCell) => inside(cell, bounds) && !blocked(cell[0], cell[1]);
  if (!walkable(goal)) return null;
  if (start[0] === goal[0] && start[1] === goal[1]) return [];
  const directions: InteriorCell[] = [
    [0, -1], [-1, 0], [1, 0], [0, 1],
    [-1, -1], [1, -1], [-1, 1], [1, 1],
  ];
  const heuristic = (a: InteriorCell, b: InteriorCell) => {
    const dx = Math.abs(a[0] - b[0]), dz = Math.abs(a[1] - b[1]);
    return Math.max(dx, dz) + (Math.SQRT2 - 1) * Math.min(dx, dz);
  };
  const open: InteriorCell[] = [start];
  const cameFrom = new Map<string, InteriorCell>();
  const gScore = new Map<string, number>([[keyOf(start), 0]]);
  const closed = new Set<string>();
  while (open.length) {
    open.sort((a, b) =>
      (gScore.get(keyOf(a))! + heuristic(a, goal)) -
      (gScore.get(keyOf(b))! + heuristic(b, goal)) ||
      keyOf(a).localeCompare(keyOf(b)),
    );
    const current = open.shift()!;
    const currentKey = keyOf(current);
    if (current[0] === goal[0] && current[1] === goal[1]) {
      const path: InteriorCell[] = [goal];
      let cursor = goal;
      while (keyOf(cursor) !== keyOf(start)) {
        const previous = cameFrom.get(keyOf(cursor));
        if (!previous) return null;
        path.push(previous);
        cursor = previous;
      }
      path.pop();
      return path.reverse();
    }
    closed.add(currentKey);
    for (const [dx, dz] of directions) {
      const next: InteriorCell = [current[0] + dx, current[1] + dz];
      const nextKey = keyOf(next);
      if (closed.has(nextKey) || !walkable(next)) continue;
      if (dx !== 0 && dz !== 0) {
        if (!walkable([current[0] + dx, current[1]]) ||
            !walkable([current[0], current[1] + dz])) continue;
      }
      const tentative = gScore.get(currentKey)! + (dx !== 0 && dz !== 0 ? Math.SQRT2 : 1);
      if (tentative >= (gScore.get(nextKey) ?? Infinity)) continue;
      cameFrom.set(nextKey, current);
      gScore.set(nextKey, tentative);
      if (!open.some(cell => keyOf(cell) === nextKey)) open.push(next);
    }
  }
  return null;
}
