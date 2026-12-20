import type { SupabaseClient } from "@supabase/supabase-js";

export type QaThread = {
  id: string;
  event_id: string | null;
  rider_user_id: string | null;
  channel: string;
  wa_name: string | null;
  wa_phone: string | null;
  last_message_at: string | null;
  created_at: string;
  event: { name: string } | null;
  rider: { full_name: string | null; email: string | null } | null;
};

/** The rider foreign key points to Auth, not profiles. Read profiles separately
 * with the caller's existing RLS instead of requesting a nonexistent embed. */
export async function loadQaThreads(client: SupabaseClient<any>): Promise<QaThread[]> {
  const threads: Omit<QaThread, "rider">[] = [];
  for (;;) {
    const { data, error } = await client
      .from("admin_qa_threads")
      .select("id, event_id, rider_user_id, channel, wa_phone, wa_name, last_message_at, created_at, event:events(name)")
      .order("last_message_at", { ascending: false, nullsFirst: false })
      .order("id", { ascending: false })
      .range(threads.length, threads.length + 999);
    if (error) throw new Error(error.message);
    if (!data?.length) break;
    threads.push(...(data as unknown as Omit<QaThread, "rider">[]));
  }
  const ids = [...new Set(threads.flatMap((t) => t.rider_user_id ? [t.rider_user_id] : []))];
  const profiles = new Map<string, NonNullable<QaThread["rider"]>>();
  for (let i = 0; i < ids.length; i += 100) {
    let offset = 0;
    for (;;) {
      const { data, error } = await client.from("profiles")
        .select("id, full_name, email")
        .in("id", ids.slice(i, i + 100))
        .order("id", { ascending: true })
        .range(offset, offset + 99);
      if (error) throw new Error(error.message);
      if (!data?.length) break;
      for (const p of data) profiles.set(p.id, { full_name: p.full_name, email: p.email });
      offset += data.length;
    }
  }
  return threads.map((t) => ({ ...t, rider: t.rider_user_id ? profiles.get(t.rider_user_id) ?? null : null }));
}