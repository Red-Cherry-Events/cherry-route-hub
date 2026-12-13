import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { cardinalDirection, offRouteMessage, privateRouteProgress } from "./private-route-guidance";
import type { LatLngAlt } from "./geo";

const horizontal: LatLngAlt[][] = [[[18, -34], [18.01, -34]]];

describe("private route guidance", () => {
  it("reports distance along and remaining on the route", () => {
    const progress = privateRouteProgress(horizontal, -34, 18.005);
    assert.ok(progress);
    assert.ok(Math.abs(progress.alongM - 460) < 15);
    assert.ok(Math.abs(progress.remainingM - 460) < 15);
    assert.ok(progress.offCourseM < 1);
  });

  it("stays quiet at 40 m off the route", () => {
    const progress = privateRouteProgress(horizontal, -33.99965, 18.005);
    assert.ok(progress);
    assert.equal(offRouteMessage(progress, { lat: -33.99965, lng: 18.005 }), null);
  });

  it("points towards the nearest route point beyond 40 m", () => {
    const position = { lat: -34.001, lng: 18.005 };
    const progress = privateRouteProgress(horizontal, position.lat, position.lng);
    assert.ok(progress);
    assert.match(offRouteMessage(progress, position) ?? "", /^Off route by 111 m · nearest point is to the N$/);
  });

  it("uses compass directions for the nearest point", () => {
    assert.equal(cardinalDirection({ lat: -34, lng: 18 }, { lat: -34, lng: 18.001 }), "E");
    assert.equal(cardinalDirection({ lat: -34, lng: 18 }, { lat: -34.001, lng: 18 }), "S");
  });
});
