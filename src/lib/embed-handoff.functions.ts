import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import { claimCodeHash, completedCodeHash, isHandoffCode } from "@/lib/embed-handoff";

const CodeInput = z.object({ code: z.string().refine(isHandoffCode, "Invalid code") });
const VerifierInput = z.object({ verifier: z.string().refine(isHandoffCode, "Invalid code") });

/** The signed-in rider's tab marks the website chat's code as theirs (once per code). */
export const completeEmbedHandoff = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => CodeInput.parse(input))
  .handler(async ({ data }) => {
    const { resolveOptionalUserId } = await import("@/lib/app-bot.server");
    const userId = await resolveOptionalUserId(getRequestHeader("authorization") ?? null);
    if (!userId) throw new Error("Please sign in first.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const admin = supabaseAdmin as any;
    await admin.from("embed_handoffs").delete().lt("created_at", new Date(Date.now() - 86_400_000).toISOString());
    const now = new Date();
    const { error } = await admin.from("embed_handoffs").insert({
      code_hash: await completedCodeHash(data.code),
      user_id: userId,
      created_at: now.toISOString(),
      completed_at: now.toISOString(),
      expires_at: new Date(now.getTime() + 10 * 60_000).toISOString(),
    });
    // A repeat for the same code (refresh, second tab) is fine: the first completion stands.
    if (error && error.code !== "23505") {
      console.error("[embed-handoff] complete failed", error.message);
      throw new Error("Could not connect the chat. Please try again.");
    }
    return { ok: true };
  });

/** The website chat swaps its secret verifier (never in any URL) for a one-time sign-in token hash. */
export const claimEmbedHandoff = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => VerifierInput.parse(input))
  .handler(async ({ data }): Promise<{ status: "pending" } | { status: "ready"; tokenHash: string }> => {
    const { enforceRequestQuota } = await import("@/lib/request-quota.server");
    await enforceRequestQuota("embed-handoff-claim", 400, null);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const admin = supabaseAdmin as any;
    const { data: rows } = await admin
      .from("embed_handoffs")
      .update({ claimed_at: new Date().toISOString() })
      .eq("code_hash", await claimCodeHash(data.verifier))
      .is("claimed_at", null)
      .not("completed_at", "is", null)
      .gt("expires_at", new Date().toISOString())
      .select("user_id");
    const userId = rows?.[0]?.user_id as string | undefined;
    if (!userId) return { status: "pending" };
    const { data: u } = await supabaseAdmin.auth.admin.getUserById(userId);
    const email = u.user?.email;
    if (!email) return { status: "pending" };
    const { data: link, error } = await supabaseAdmin.auth.admin.generateLink({ type: "magiclink", email });
    const tokenHash = link?.properties?.hashed_token;
    if (error || !tokenHash) {
      console.error("[embed-handoff] link failed", error?.message);
      return { status: "pending" };
    }
    return { status: "ready", tokenHash };
  });
