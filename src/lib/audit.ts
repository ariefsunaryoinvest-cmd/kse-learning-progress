import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

// Tindakan yang memakai service role tidak punya auth.uid(), jadi aktor dicatat manual.
// JANGAN pernah memasukkan password atau data rahasia ke `data`.
export async function logAdminAction(
  actorId: string, action: string, table: string, entityId: string | null, data?: Record<string, unknown>,
) {
  await createAdminClient().from("activity_logs").insert({
    actor_id: actorId, action, entity_table: table, entity_id: entityId, new_data: data ?? null,
  });
}
