import { rp } from "@/lib/civic";
/** Government RPCs return {ok:false,error} for denials (so the audit log survives). Convert that into a thrown Error. */
export async function gov<T = any>(fn: string, args?: Record<string, unknown>): Promise<T> {
  const r: any = await rp(fn, args);
  if (r && typeof r === "object" && !Array.isArray(r) && r.ok === false) throw new Error(r.error || "Not allowed");
  return r as T;
}
export const GOV_CATEGORIES: [string, string, string][] = [
  ["road_construction", "Road construction", "road"], ["bridge", "Bridge", "road"], ["hospital", "Hospital", "plot"], ["university", "University", "plot"],
  ["school", "School", "plot"], ["housing", "Housing estate", "plot"], ["park", "Public park", "plot"], ["sports", "Sports complex", "plot"],
  ["govt_building", "Government building", "plot"], ["electricity", "Electricity", "plot"], ["water", "Water", "plot"], ["terminal", "Transport terminal", "plot"],
  ["market", "Market", "plot"], ["recreation", "Recreation", "plot"], ["environment", "Environment", "plot"],
];
