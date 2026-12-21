import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { appPathFromUrl, resolveOpenedLink } from "./app-links";

describe("appPathFromUrl", () => {
  it("returns the path, query and hash for Rider Hub addresses", () => {
    assert.equal(appPathFromUrl("https://riderhub.redcherryevents.co.za/spectate/abc?tab=results#top"), "/spectate/abc?tab=results#top");
    assert.equal(appPathFromUrl("https://riderapp.redcherryevents.co.za/events/abc/map"), "/events/abc/map");
    assert.equal(appPathFromUrl("https://riderhub.redcherryevents.co.za"), "/");
  });

  it("ignores other sites, look-alike hosts and server paths", () => {
    assert.equal(appPathFromUrl("https://www.redcherryevents.co.za/events"), null);
    assert.equal(appPathFromUrl("https://riderhub.redcherryevents.co.za.evil.example/x"), null);
    assert.equal(appPathFromUrl("https://riderhub.redcherryevents.co.za/api/public/og"), null);
    assert.equal(appPathFromUrl("javascript:alert(1)"), null);
    assert.equal(appPathFromUrl("not a link"), null);
  });
});

describe("resolveOpenedLink", () => {
  it("opens plain Rider Hub links at their page", () => {
    assert.deepEqual(resolveOpenedLink("https://riderhub.redcherryevents.co.za/my-events/abc?tab=routes"), {
      path: "/my-events/abc?tab=routes",
    });
  });

  it("unwraps tracked email links that point at a Rider Hub page", () => {
    const inner = "https://riderhub.redcherryevents.co.za/my-events/abc?tab=packing";
    const url = `https://riderapp.redcherryevents.co.za/api/public/e/c/1234?u=${encodeURIComponent(inner)}`;
    assert.deepEqual(resolveOpenedLink(url), {
      path: "/my-events/abc?tab=packing",
      trackUrl: `/api/public/e/c/1234?u=${encodeURIComponent(inner)}`,
    });
  });

  it("leaves tracked links to other sites to the server redirect", () => {
    const url = `https://riderhub.redcherryevents.co.za/api/public/e/c/1234?u=${encodeURIComponent("https://entries.example/enter")}`;
    assert.deepEqual(resolveOpenedLink(url), {
      path: `/api/public/e/c/1234?u=${encodeURIComponent("https://entries.example/enter")}`,
    });
  });

  it("ignores links to other sites", () => {
    assert.equal(resolveOpenedLink("https://example.com/x"), null);
  });
});
