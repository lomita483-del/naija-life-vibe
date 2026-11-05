import { describe, expect, it } from "vitest";
import { animationForVenueGroup, getVenueGroupKind } from "./venueActivities";

describe("venue group activity routing", () => {
  it("enables only the dedicated gym, stadium and clubhouse destinations", () => {
    expect(getVenueGroupKind({ slug: "oasis-gym" })).toBe("gym");
    expect(getVenueGroupKind({ slug: "oasis-national-stadium" })).toBe("football");
    expect(getVenueGroupKind({ slug: "clubhouse" })).toBe("club");
    expect(getVenueGroupKind({ slug: "michael-gym" })).toBe("gym");
    expect(getVenueGroupKind({ slug: "michael-stadium" })).toBe("football");
    expect(getVenueGroupKind({ slug: "michael-club-party" })).toBe("club");
  });

  it("does not expose group activities at unrelated locations", () => {
    expect(getVenueGroupKind({ slug: "hospital", name: "Hospital" })).toBeNull();
    expect(getVenueGroupKind({ slug: "nightlife-district" })).toBeNull();
    expect(getVenueGroupKind({ slug: "oasis-gym-duplicate" })).toBeNull();
  });

  it("maps each group to the matching shared avatar activity", () => {
    expect(animationForVenueGroup("gym")).toBe("exercise");
    expect(animationForVenueGroup("football")).toBe("football");
    expect(animationForVenueGroup("club")).toBe("dance");
  });
});
