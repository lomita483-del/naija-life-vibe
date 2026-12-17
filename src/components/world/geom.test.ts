import { describe, expect, it } from "vitest";
import { catmull, clamp, dist, lerp, makePoly, nearestOnPoly, polyAt, smooth } from "./geom";

describe("world geometry primitives", () => {
  it("calculates distances and interpolates scalar values", () => {
    expect(dist([0, 0], [3, 4])).toBe(5);
    expect(lerp(10, 20, 0.25)).toBe(12.5);
    expect(clamp(12, 0, 10)).toBe(10);
  });

  it("builds cumulative polyline distances and samples along the line", () => {
    const path = makePoly([[0, 0], [3, 0], [3, 4]]);
    expect(path.cum).toEqual([0, 3, 7]);
    expect(path.len).toBe(7);
    expect(polyAt(path, 5)).toMatchObject({ x: 3, z: 2, tx: 0, tz: 1 });
  });

  it("finds the nearest point, side and distance on a road segment", () => {
    const path = makePoly([[0, 0], [10, 0]]);
    expect(nearestOnPoly(path, 4, 3)).toMatchObject({
      s: 4,
      d: 3,
      x: 4,
      z: 0,
      side: 1,
    });
  });

  it("keeps Catmull-Rom paths anchored to their first and last control points", () => {
    const points = catmull([[0, 0], [4, 0], [8, 4], [12, 4]], 8);
    expect(points[0]).toEqual([0, 0]);
    expect(points.at(-1)).toEqual([12, 4]);
    expect(points.length).toBeGreaterThan(4);
  });

  it("smooths and clamps interpolation at both endpoints", () => {
    expect(smooth(0, 10, -5)).toBe(0);
    expect(smooth(0, 10, 15)).toBe(1);
    expect(smooth(0, 10, 5)).toBeCloseTo(0.5);
  });
});
