// Splits a rider's logged assistant messages into separate past chats.
// A gap of more than an hour between messages starts a new chat.
export type HistoryMsg = { role: "user" | "assistant"; content: string; at: string };
export type PastChat = { id: string; title: string; startedAt: string; messages: HistoryMsg[] };

export const CHAT_GAP_MS = 60 * 60 * 1000;

export function groupIntoChats(rows: HistoryMsg[], limit = 30): PastChat[] {
  const sorted = [...rows].sort((a, b) => a.at.localeCompare(b.at));
  const chats: PastChat[] = [];
  let current: PastChat | null = null;
  let last = 0;
  for (const m of sorted) {
    const t = Date.parse(m.at);
    if (!current || t - last > CHAT_GAP_MS) {
      current = { id: m.at, title: "", startedAt: m.at, messages: [] };
      chats.push(current);
    }
    current.messages.push(m);
    if (!current.title && m.role === "user") current.title = m.content.slice(0, 80);
    last = t;
  }
  return chats
    .filter((c) => c.messages.some((m) => m.role === "user"))
    .reverse()
    .slice(0, limit);
}
