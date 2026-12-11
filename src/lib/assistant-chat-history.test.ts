import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { groupIntoChats } from "./assistant-chat-history";

describe("groupIntoChats", () => {
  it("starts a new chat after an hour gap and lists newest first", () => {
    const chats = groupIntoChats([
      { role: "user", content: "First", at: "2026-12-01T08:00:00Z" },
      { role: "assistant", content: "A1", at: "2026-12-01T08:00:05Z" },
      { role: "user", content: "Follow up", at: "2026-12-01T08:30:00Z" },
      { role: "user", content: "Second", at: "2026-12-01T10:00:00Z" },
    ]);
    assert.deepEqual(chats.map((c) => c.title), ["Second", "First"]);
    assert.equal(chats[1]?.messages.length, 3);
  });
});
