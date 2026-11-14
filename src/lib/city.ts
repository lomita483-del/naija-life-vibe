/** City of a location row. Oasis City is closed, so a missing location (not loaded yet, guest, new player) means Michael City. */
export const cityOfLocation = (l?: { city_id?: unknown } | null): string => (l ? String(l.city_id ?? "oasis") : "michael_city");
