import test from "node:test";
import assert from "node:assert/strict";
import { allRows } from "./all-rows";

function source(total: number, cap: number, failAt = -1) {
  const calls: [number, number][] = [];
  const build = () => ({
    range: async (from: number, to: number) => {
      calls.push([from, to]);
      if (from === failAt) return { data: null, error: { message: "boom" } };
      const end = Math.min(total, to + 1, from + cap);
      return { data: Array.from({ length: Math.max(0, end - from) }, (_, i) => from + i), error: null };
    },
  });
  return { build, calls };
}

test("reads past the 1,000-row cap without losing or repeating rows", async () => {
  const { build } = source(2590, 1000);
  const rows = await allRows(build);
  assert.equal(rows.length, 2590);
  assert.deepEqual(rows.slice(998, 1002), [998, 999, 1000, 1001]);
  assert.equal(new Set(rows).size, 2590);
});

test("still reads everything when the service caps pages lower than requested", async () => {
  const { build } = source(1312, 400);
  assert.equal((await allRows(build)).length, 1312);
});

test("a failed page rejects instead of returning a short list", async () => {
  const { build } = source(2500, 1000, 1000);
  await assert.rejects(allRows(build), /boom/);
});

test("more rows than the allowed maximum rejects instead of truncating", async () => {
  const { build } = source(5000, 1000);
  await assert.rejects(allRows(build, 1500), /More than 1500 rows/);
});
