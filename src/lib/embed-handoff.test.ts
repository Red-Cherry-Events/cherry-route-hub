import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  claimCodeHash,
  completedCodeHash,
  connectNeedsConfirm,
  handoffChallenge,
  handoffCheck,
  isHandoffCode,
  newHandoffVerifier,
} from "./embed-handoff";
import { safeAuthTarget } from "./auth-navigation";

describe("website chat sign-in hand-off", () => {
  it("makes a fresh 32-byte url-safe verifier each time", () => {
    const a = newHandoffVerifier();
    assert.equal(a.length, 43);
    assert.ok(isHandoffCode(a));
    assert.notEqual(a, newHandoffVerifier());
  });

  it("verifier → h → lookup finds the completed hand-off", async () => {
    const verifier = newHandoffVerifier();
    const h = await handoffChallenge(verifier);
    assert.ok(isHandoffCode(h));
    assert.notEqual(h, verifier);
    assert.equal(await claimCodeHash(verifier), await completedCodeHash(h));
  });

  it("h copied from a URL cannot claim", async () => {
    const h = await handoffChallenge(newHandoffVerifier());
    assert.notEqual(await claimCodeHash(h), await completedCodeHash(h));
  });

  it("untrusted connect tabs need the rider to confirm", () => {
    const h = "x".repeat(43);
    assert.equal(connectNeedsConfirm(null, h), true);
    assert.equal(connectNeedsConfirm("y".repeat(43), h), true);
    assert.equal(connectNeedsConfirm(h, h), false);
  });

  it("shows the same 4-character check on both screens", async () => {
    const h = await handoffChallenge(newHandoffVerifier());
    const c = await handoffCheck(h);
    assert.match(c, /^[0-9A-F]{4}$/);
    assert.equal(c, await handoffCheck(h));
  });

  it("rejects anything that isn't a hand-off code", () => {
    for (const c of ["", "short", "a".repeat(43) + "/", 123, null]) assert.equal(isHandoffCode(c), false);
  });

  it("keeps the connect page and its challenge as the sign-in destination", () => {
    const next = `/embed/connect?h=${"a".repeat(43)}&theme=pep`;
    assert.equal(safeAuthTarget(next), next);
    assert.equal(safeAuthTarget("//evil.com/embed/connect?h=x"), "/");
  });
});
