export type VenueGroupKind = "gym" | "football" | "club";
export type VenueLocationLike = { slug?: unknown; name?: unknown };

/** Keep client-side venue routing aligned with the server's strict location-slug allowlist. */
export function getVenueGroupKind(location: VenueLocationLike): VenueGroupKind | null {
  const slug = String(location.slug ?? "").trim().toLowerCase();
  if (slug === "oasis-gym" || slug === "michael-gym") return "gym";
  if (slug === "oasis-national-stadium" || slug === "michael-stadium") return "football";
  if (slug === "clubhouse" || slug === "michael-club-party" || slug === "michael-nightlife-venue") return "club";
  return null;
}

export function animationForVenueGroup(kind: VenueGroupKind): "exercise" | "football" | "dance" {
  if (kind === "gym") return "exercise";
  if (kind === "football") return "football";
  return "dance";
}
