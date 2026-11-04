import { describe, expect, it } from "vitest";
import { buildMichaelCityGeo } from "./michaelCityGeo";
import {
  MICHAEL_LANDMARKS,
  MICHAEL_ROADS,
  michaelCanStand,
  michaelMapPoint,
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
    expect(names).toHaveLength(requiredNames.length);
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
    for (const [x,y] of [[48,8],[83,13],[52,51],[14,86],[56,97]]) {
      const world = michaelWorldPoint(x,y);
      const map = michaelMapPoint(world[0],world[1]);
      expect(map[0]).toBeCloseTo(x,5);
      expect(map[1]).toBeCloseTo(y,5);
    }
  });

  it("allows the island and roundabout but blocks water and landmark footprints", () => {
    const [cx,cz] = michaelWorldPoint(50,51);
    const [ix,iz] = michaelWorldPoint(7,28);
    const [waterX,waterZ] = michaelWorldPoint(0,0);
    const [hospitalX,hospitalZ] = michaelWorldPoint(61,48);
    expect(michaelCanStand(cx,cz)).toBe(true);
    expect(michaelCanStand(ix,iz)).toBe(true);
    expect(michaelCanStand(waterX,waterZ)).toBe(false);
    expect(michaelCanStand(hospitalX,hospitalZ)).toBe(false);
  });

  it("builds non-empty finite 3D city geometry", () => {
    const chunks = buildMichaelCityGeo();
    expect(chunks).toHaveLength(1);
    expect(chunks[0].tris).toBeGreaterThan(5000);
    expect(chunks[0].pos.length).toBeGreaterThan(45000);
    expect(chunks[0].pos.every(Number.isFinite)).toBe(true);
    expect(chunks[0].nor.every(Number.isFinite)).toBe(true);
  });

  it("returns a finite travel duration for local journeys", () => {
    const a = michaelWorldPoint(16,48);
    const b = michaelWorldPoint(83,13);
    expect(Number.isFinite(michaelTripSeconds(a,b,"uber"))).toBe(true);
    expect(michaelTripSeconds(a,b,"uber")).toBeGreaterThan(0);
  });
});
