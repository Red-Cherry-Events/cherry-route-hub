import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

function source(path: string) {
  return readFileSync(fileURLToPath(new URL(path, import.meta.url)), "utf8");
}

describe("private route location stays opt-in", () => {
  it("does not weaken the normal route map location rule", () => {
    const normalMap = source("./route-map-inner.tsx");
    assert.equal(normalMap.includes("navigator.geolocation"), false);
    assert.equal(normalMap.includes("watchPosition"), false);
    assert.equal(normalMap.includes("getCurrentPosition"), false);
  });

  it("mounts follow mode only after the explicit button tap", () => {
    const page = source("../routes/run.$slug.tsx");
    assert.match(page, /onClick=\{\(\) => setFollowOpen\(true\)\}/);
    assert.match(page, /\{followOpen && route \?/);
    assert.equal(page.includes("navigator.geolocation"), false);
  });

  it("starts and stops one device watch inside follow mode", () => {
    const follow = source("./private-route-follow.tsx");
    assert.match(follow, /useEffect\(\(\) => \{[\s\S]*?navigator\.geolocation\.watchPosition/);
    assert.match(follow, /return \(\) => navigator\.geolocation\.clearWatch\(watchId\)/);
    assert.equal(follow.includes("tracking_points"), false);
    assert.equal(follow.includes("supabase"), false);
  });
});
