export type HudSkills = {
  tech_skill?: number | null;
  haggling?: number | null;
  street_smarts?: number | null;
  corporate_influence?: number | null;
};

/** A read-only summary of the four existing 0–100 character skills. */
export function characterProgress(state: HudSkills | null) {
  const skills: (number | null | undefined)[] = [state?.tech_skill, state?.haggling, state?.street_smarts, state?.corporate_influence];
  const totalXp = skills.reduce<number>((sum, value) => sum + Math.max(0, Math.min(100, Number.isFinite(Number(value)) ? Number(value) : 0)), 0);
  const roundedXp = Math.round(totalXp);
  return {
    level: Math.floor(roundedXp / 100) + 1,
    xp: roundedXp % 100,
    totalXp: roundedXp,
  };
}

/** Convert a pointer offset into the same forward/turn input used by the world. */
export function joystickVector(dx: number, dy: number, radius: number, deadzone = 8) {
  const safeRadius = Math.max(1, radius);
  return {
    fwd: Math.abs(dy) < deadzone ? 0 : -dy / safeRadius,
    turn: Math.abs(dx) < deadzone ? 0 : dx / safeRadius,
  };
}

export function percent(value: unknown) {
  const numeric = Number(value);
  return Math.round(Math.max(0, Math.min(100, Number.isFinite(numeric) ? numeric : 0)));
}
