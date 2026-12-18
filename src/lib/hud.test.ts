import { describe, expect, it } from "vitest";
import { characterProgress, joystickVector, percent } from "./hud";

describe("HUD character progress", () => {
  it("starts at level one with no earned skill XP", () => {
    expect(characterProgress(null)).toEqual({ level: 1, xp: 0, totalXp: 0 });
  });

  it("uses the existing four skills for level and compact XP", () => {
    expect(characterProgress({ tech_skill: 40, haggling: 30, street_smarts: 35, corporate_influence: 20 }))
      .toEqual({ level: 2, xp: 25, totalXp: 125 });
  });
});

describe("HUD controls", () => {
  it("maps an upward drag to forward movement", () => {
    expect(joystickVector(0, -34, 34)).toEqual({ fwd: 1, turn: 0 });
  });

  it("maps a rightward drag to right steering and releases the centre deadzone", () => {
    expect(joystickVector(17, 0, 34)).toEqual({ fwd: 0, turn: 0.5 });
    expect(joystickVector(3, -3, 34)).toEqual({ fwd: 0, turn: 0 });
  });

  it("clamps displayed vitals to real percentages", () => {
    expect(percent(105)).toBe(100);
    expect(percent(-2)).toBe(0);
    expect(percent(67.6)).toBe(68);
  });
});
