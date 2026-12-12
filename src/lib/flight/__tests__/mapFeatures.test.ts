import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { AIRPORT_MAP } from "../airports";
import { computeCorridorTiles, generateFlightPath } from "../geodesic";
import { computeRouteMapFeatures } from "../routeFeatures";

describe("Offline zoomed-in corridor tiles & route map features", () => {
  it("downloads zoomed-in tiles (z3-z10) along the flight path within tile cap", () => {
    const ind = AIRPORT_MAP.IND;
    const den = AIRPORT_MAP.DEN;
    assert.ok(ind && den);

    const { points } = generateFlightPath(ind, den, 180, 140);
    const tiles = computeCorridorTiles(points);

    assert.ok(tiles.length > 0, "Should compute corridor tiles");
    assert.ok(tiles.length <= 1400, "Should stay within maxTiles cap");

    const zooms = new Set(tiles.map((t) => t.z));
    assert.ok(zooms.has(3), "Should include overview zoom 3");
    assert.ok(zooms.has(7), "Should include zoomed-in level 7");
    assert.ok(zooms.has(9), "Should include zoomed-in level 9");
    assert.ok(zooms.has(10), "Should include close-up zoomed-in level 10");
  });

  it("marks major cities, smaller regional cities, and large bodies of water along the flight path", () => {
    const jfk = AIRPORT_MAP.JFK;
    const lax = AIRPORT_MAP.LAX;
    assert.ok(jfk && lax);

    const { points } = generateFlightPath(jfk, lax, 360, 140);
    const features = computeRouteMapFeatures(points);

    const cityNames = features
      .filter((f) => f.feature.kind === "city")
      .map((f) => f.feature.name);
    const smallCityNames = features
      .filter((f) => f.feature.kind === "city" && f.feature.tier === "small")
      .map((f) => f.feature.name);
    const waterNames = features
      .filter((f) => f.feature.kind === "water")
      .map((f) => f.feature.name);

    assert.ok(cityNames.includes("New York City"), "Should mark origin city");
    assert.ok(cityNames.includes("Indianapolis"), "Should mark en-route city Indianapolis");
    assert.ok(cityNames.includes("Kansas City"), "Should mark en-route city Kansas City");
    assert.ok(cityNames.includes("Los Angeles"), "Should mark destination city");

    assert.ok(smallCityNames.includes("Terre Haute"), "Should mark smaller regional city Terre Haute");
    assert.ok(smallCityNames.includes("Topeka"), "Should mark smaller regional city Topeka");
    assert.ok(smallCityNames.length >= 10, "Should mark many smaller regional cities along route");

    assert.ok(waterNames.includes("Mississippi River"), "Should mark Mississippi River");
    assert.ok(waterNames.includes("Colorado River"), "Should mark Colorado River");
    assert.ok(waterNames.length >= 3, "Should mark multiple large bodies of water");

    // Results should be ordered along the flight path
    for (let i = 1; i < features.length; i++) {
      assert.ok(features[i].progress >= features[i - 1].progress);
    }
  });
});
