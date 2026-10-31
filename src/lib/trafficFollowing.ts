export type TrafficSignal = "green" | "amber" | "red";

export type TrafficAdvance = {
  progress: number;
  speed: number;
};

/**
 * Advances a vehicle around a normalized lane while respecting a leader gap
 * and a stop line. Progress wraps from 1 back to 0.
 */
export function advanceTrafficProgress(
  progress: number,
  speed: number,
  deltaSeconds: number,
  options: {
    laneLength: number;
    maxSpeed: number;
    leaderProgress?: number;
    minimumGap?: number;
    stopProgress?: number;
    signal?: TrafficSignal;
    braking?: number;
  },
): TrafficAdvance {
  const length = Math.max(0.001, options.laneLength);
  const dt = Math.max(0, Math.min(deltaSeconds, 0.05));
  const p = ((progress % 1) + 1) % 1;
  let target = Math.max(0, options.maxSpeed);

  if (options.leaderProgress !== undefined) {
    const leader = ((options.leaderProgress % 1) + 1) % 1;
    const gap = ((leader - p + 1) % 1) * length;
    const safeGap = Math.max(0, gap - (options.minimumGap ?? 4));
    target = Math.min(target, Math.sqrt(2 * (options.braking ?? 5) * safeGap));
  }

  if (options.stopProgress !== undefined && options.signal !== "green") {
    const distance = ((options.stopProgress - p + 1) % 1) * length;
    if (distance < length * 0.5) {
      const safeDistance = Math.max(0, distance - 1.5);
      target = Math.min(target, Math.sqrt(2 * (options.braking ?? 5) * safeDistance));
    }
  }

  const nextSpeed = speed < target
    ? Math.min(target, speed + 5 * dt)
    : Math.max(target, speed - 9 * dt);
  const nextProgress = (p + (nextSpeed * dt) / length) % 1;
  return { progress: nextProgress, speed: nextSpeed };
}
