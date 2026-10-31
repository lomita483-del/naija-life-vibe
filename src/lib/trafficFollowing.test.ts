import { describe, expect, it } from "vitest";
import { advanceTrafficProgress } from "./trafficFollowing";

describe("advanceTrafficProgress", () => {
  it("moves forward and wraps at the end of the lane", () => {
    const result = advanceTrafficProgress(0.99, 8, 0.05, { laneLength: 20, maxSpeed: 8 });
    expect(result.progress).toBeLessThan(1);
    expect(result.progress).toBeGreaterThan(0);
  });

  it("slows for a red signal before the stop line", () => {
    const result = advanceTrafficProgress(0.45, 8, 0.05, {
      laneLength: 100, maxSpeed: 8, stopProgress: 0.5, signal: "red",
    });
    expect(result.speed).toBeLessThan(8);
  });

  it("does not apply the stop line when the signal is green", () => {
    const result = advanceTrafficProgress(0.45, 8, 0.05, {
      laneLength: 100, maxSpeed: 8, stopProgress: 0.5, signal: "green",
    });
    expect(result.speed).toBe(8);
  });

  it("keeps a following vehicle behind its leader", () => {
    const result = advanceTrafficProgress(0.2, 8, 0.05, {
      laneLength: 100, maxSpeed: 8, leaderProgress: 0.22, minimumGap: 5,
    });
    expect(result.speed).toBeLessThan(8);
  });
});
