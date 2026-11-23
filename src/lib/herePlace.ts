import { useEffect, useState } from "react";

/** Where the character is standing right now (not just the last building visited). */
let current: string | null = null;
const EVT = "lagos-here-label";

export function placeLabel(name: string | null, dist: number, doorR = 5.5): string | null {
  if (!name) return null;
  if (dist <= doorR) return name;
  if (dist <= 30) return "Outside · near " + name;
  return "On the road · near " + name;
}

export function publishHere(label: string | null) {
  if (label === current) return;
  current = label;
  window.dispatchEvent(new CustomEvent(EVT, { detail: label }));
}

export function useHereLabel(fallback: string): string {
  const [v, setV] = useState<string | null>(current);
  useEffect(() => {
    const on = (e: Event) => setV((e as CustomEvent).detail ?? null);
    window.addEventListener(EVT, on);
    return () => window.removeEventListener(EVT, on);
  }, []);
  return v ?? fallback;
}
