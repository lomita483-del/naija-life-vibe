/** Resolve the city from a location row; legacy or unknown rows default to the active Michael City world. */
export type CityId = "oasis" | "michael_city";
export const cityOfLocation = (location?: { city_id?: unknown } | null): CityId => {
  const cityId = String(location?.city_id ?? "").trim().toLowerCase();
  return cityId === "oasis" ? "oasis" : "michael_city";
};

export const oppositeCity = (city: CityId): CityId => city === "oasis" ? "michael_city" : "oasis";
