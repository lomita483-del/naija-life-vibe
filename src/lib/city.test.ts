import { describe, expect, it } from "vitest";
import { cityOfLocation, oppositeCity } from "./city";

describe("cityOfLocation", () => {
  it("uses the city id stored on the location", () => {
    expect(cityOfLocation({ city_id: "michael_city" })).toBe("michael_city");
    expect(cityOfLocation({ city_id: "oasis" })).toBe("oasis");
  });

  it("selects the other city for an intercity trip", () => {
    expect(oppositeCity("michael_city")).toBe("oasis");
    expect(oppositeCity("oasis")).toBe("michael_city");
  });

  it("defaults legacy and missing locations to Michael City", () => {
    expect(cityOfLocation(null)).toBe("michael_city");
    expect(cityOfLocation(undefined)).toBe("michael_city");
    expect(cityOfLocation({})).toBe("michael_city");
    expect(cityOfLocation({ city_id: null })).toBe("michael_city");
  });
});
