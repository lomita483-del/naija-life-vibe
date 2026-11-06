import { describe, expect, it } from "vitest";
import { buildMichaelCityGeo } from "./michaelCityGeo";
import {
  MICHAEL_LANDMARKS,
  MICHAEL_ROADS,
  michaelBlockBuildings,
  michaelCanStand,
  michaelHouses,
  michaelInParcel,
  michaelMapPoint,
  michaelRoute,
  michaelTripSeconds,
  michaelWorldPoint,
} from "./michaelCityLayout";

const requiredNames = [
  "Airport","Stadium","Club Party","Lounge","Bar","Island (Bridge Access)",
  "Social Grounds","Estates","Retail Shops","Boutique","Car Dealership",
  "City Roundabout","Hospital","Pharmacy","Police Station","Police","EFCC Office",
  "Market Square","Food Stalls","Transit Hub","Movie Theater","Nightlife Venue",
  "Casino","Black Market","Convenience Store","Seaport","Train Station",
  "Employment Center","Job Board","CCYABA Center Office","Government Building",
  "Federal Court of Law","High Court","University Campus","Residential Area",
  "Beach","City Hall","License Center","Busstop","Gas Station","Groceries Stores",
];

describe("Michael City master layout", () => {
  it("contains every requested landmark exactly once", () => {
    const names = MICHAEL_LANDMARKS.map(item => item.name);
    // every requested landmark, plus the Gym borrowed from Oasis City
    expect(names).toHaveLength(requiredNames.length + 1);
    expect(names).toContain("Gym & Fitness Centre");
    expect(new Set(MICHAEL_LANDMARKS.map(item => item.slug)).size).toBe(names.length);
    for (const name of requiredNames) expect(names.filter(value => value === name)).toHaveLength(1);
  });

  it("keeps every landmark and road node inside the normalized city map", () => {
    for (const item of MICHAEL_LANDMARKS) {
      expect(item.x).toBeGreaterThanOrEqual(0);
      expect(item.x).toBeLessThanOrEqual(100);
      expect(item.y).toBeGreaterThanOrEqual(0);
      expect(item.y).toBeLessThanOrEqual(100);
    }
    for (const road of MICHAEL_ROADS) {
      expect(road.points.length).toBeGreaterThanOrEqual(2);
      for (const [x,y] of road.points) {
        expect(x).toBeGreaterThanOrEqual(0);
        expect(x).toBeLessThanOrEqual(100);
        expect(y).toBeGreaterThanOrEqual(0);
        expect(y).toBeLessThanOrEqual(100);
      }
    }
  });

  it("round-trips map and world coordinates", () => {
    for (const [x,y] of ([[48,8],[83,13],[52,42],[14,70],[56,88]] as const)) {
      const world = michaelWorldPoint(x,y);
      const map = michaelMapPoint(world[0]!,world[1]!);
      expect(map[0]!).toBeCloseTo(x,5);
      expect(map[1]!).toBeCloseTo(y,5);
    }
  });

  it("allows standing on land and doors but blocks water and building bodies", () => {
    const hospital = MICHAEL_LANDMARKS.find(l => l.slug === "michael-hospital")!;
    const island = MICHAEL_LANDMARKS.find(l => l.slug === "michael-island")!;
    expect(michaelCanStand(hospital.bx, hospital.bz)).toBe(false);
    expect(michaelCanStand(island.cx, island.cz)).toBe(true);
    expect(michaelCanStand(-440, -480)).toBe(false);
    for (const l of MICHAEL_LANDMARKS) expect(michaelCanStand(l.door[0], l.door[1])).toBe(true);
  });

  it("routes along roads between the airport, seaport and island", () => {
    const get = (slug: string) => MICHAEL_LANDMARKS.find(l => l.slug === slug)!.door;
    for (const [a, b] of ([["michael-airport","michael-seaport"],["michael-island","michael-stadium"],["michael-beach","michael-police"]] as const)) {
      const route = michaelRoute(get(a), get(b));
      expect(route.length).toBeGreaterThan(3);
      expect(route.every(p => Number.isFinite(p[0]) && Number.isFinite(p[1]))).toBe(true);
    }
  });

  it("builds non-empty finite 3D city geometry", () => {
    const chunks = buildMichaelCityGeo();
    expect(chunks.length).toBeGreaterThan(10);
    expect(chunks.reduce((n, c) => n + c.tris, 0)).toBeGreaterThan(40000);
    for (const c of chunks) { expect(c.pos.every(Number.isFinite)).toBe(true); expect(c.nor.every(Number.isFinite)).toBe(true); }
  });

  it("returns a finite travel duration for local journeys", () => {
    const a = michaelWorldPoint(16,48);
    const b = michaelWorldPoint(83,13);
    expect(Number.isFinite(michaelTripSeconds(a,b,"uber"))).toBe(true);
    expect(michaelTripSeconds(a,b,"uber")).toBeGreaterThan(0);
  });

  it("infill housing and blocks stay inside their parcels, clear of landmark gates and road centrelines", () => {
    const houses = michaelHouses();
    expect(houses.length).toBeGreaterThan(30);
    expect(new Set(houses.map(h => h.kind)).size).toBeGreaterThanOrEqual(3);
    const blocks = michaelBlockBuildings();
    expect(blocks.length).toBeGreaterThan(8);
    for (const b of blocks) expect(michaelInParcel(b.parcel, b.x, b.z)).toBe(true);
    for (const l of MICHAEL_LANDMARKS) {
      for (const h of houses) expect(Math.hypot(h.x - l.door[0], h.z - l.door[1])).toBeGreaterThan(3);
      for (const b of blocks) expect(Math.hypot(b.x - l.door[0], b.z - l.door[1])).toBeGreaterThan(Math.max(b.w, b.d) / 2 + .5);
      expect(michaelCanStand(l.door[0], l.door[1], .4)).toBe(true);
    }
  });
});
