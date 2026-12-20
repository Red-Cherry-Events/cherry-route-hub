import { describe, it } from "node:test";
import assert from "node:assert/strict";
import type { SupabaseClient } from "@supabase/supabase-js";
import { loadQaThreads } from "./qa-threads";

function mockClient(fail = false) {
  const calls: { table: string; select: string; offset: number; ids?: string[] }[] = [];
  const threads = [
    { id: "t1", rider_user_id: "r1", wa_name: null },
    { id: "t2", rider_user_id: null, wa_name: "WhatsApp rider" },
    { id: "t3", rider_user_id: "deleted", wa_name: null },
  ];
  const profiles = [{ id: "r1", full_name: "Test rider", email: "rider@example.com" }];
  const client = { from(table: string) {
    let select = "";
    let ids: string[] | undefined;
    const query = {
      select(value: string) { select = value; return query; },
      order() { return query; },
      in(_key: string, value: string[]) { ids = value; return query; },
      async range(offset: number) {
        calls.push({ table, select, offset, ids });
        if (fail) return { data: null, error: { message: "Read failed" } };
        // Simulate a project cap smaller than the requested page size.
        const rows = table === "profiles" ? profiles : threads;
        return { data: rows.slice(offset, offset + 1), error: null };
      },
    };
    return query;
  } } as unknown as SupabaseClient<any>;
  return { client, calls };
}

describe("Q&A rider metadata", () => {
  it("reads profiles separately and continues through short pages without losing guests", async () => {
    const { client, calls } = mockClient();
    const rows = await loadQaThreads(client);
    assert.equal(rows.length, 3);
    assert.equal(rows[0]?.rider?.full_name, "Test rider");
    assert.equal(rows[1]?.rider, null);
    assert.equal(rows[1]?.wa_name, "WhatsApp rider");
    assert.equal(rows[2]?.rider, null);
    assert.ok(calls.every((c) => !c.select.includes("profiles!")));
    assert.deepEqual(calls.filter((c) => c.table === "admin_qa_threads").map((c) => c.offset), [0, 1, 2, 3]);
    assert.deepEqual(calls.find((c) => c.table === "profiles")?.ids, ["r1", "deleted"]);
  });
  it("reports failed reads instead of returning an empty inbox", async () => {
    await assert.rejects(loadQaThreads(mockClient(true).client), /Read failed/);
  });
});