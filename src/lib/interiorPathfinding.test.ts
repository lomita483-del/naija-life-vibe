import { describe, expect, it } from "vitest";
import { findInteriorPath, snapInteriorCell } from "./interiorPathfinding";

const bounds = { xMax: 8, zMin: -8, zMax: 8 };

describe("interior 1m grid pathfinding", () => {
  it("snaps taps to integer metre cell centres", () => {
    expect(snapInteriorCell(2.49, -3.6)).toEqual([2, -4]);
  });
  it("routes around a rectangular obstacle", () => {
    const path = findInteriorPath([-3, 0], [3, 0], (x, z) => Math.abs(x) <= 1 && Math.abs(z) <= 2, bounds);
    expect(path).not.toBeNull();
    expect(path!.at(-1)).toEqual([3, 0]);
    expect(path!.every(([x, z]) => !(Math.abs(x) <= 1 && Math.abs(z) <= 2))).toBe(true);
  });
  it("does not cut diagonally through blocked corners", () => {
    const blocked = (x: number, z: number) => (x === 1 && z === 0) || (x === 0 && z === 1);
    expect(findInteriorPath([0, 0], [1, 1], blocked, { xMax: 1, zMin: 0, zMax: 1 })).toBeNull();
  });
  it("uses a doorway gap between wall segments", () => {
    const blocked = (x: number, z: number) => z === 0 && Math.abs(x) >= 2;
    const path = findInteriorPath([0, 3], [0, -3], blocked, bounds);
    expect(path).not.toBeNull();
    expect(path!.some(([x, z]) => z === 0 && x === 0)).toBe(true);
  });
  it("rejects locked or unreachable destinations", () => {
    const blocked = (_x: number, z: number) => z === 0;
    expect(findInteriorPath([0, 2], [0, -2], blocked, bounds)).toBeNull();
    expect(findInteriorPath([0, 2], [0, 0], blocked, bounds)).toBeNull();
  });
});
