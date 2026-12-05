import "server-only";
import { createClient } from "@supabase/supabase-js";

// Secret key (role service_role): MELEWATI RLS. Hanya dipakai di server action SETELAH requireRole("manager").
export function createAdminClient() {
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!key) throw new Error("SUPABASE_SECRET_KEY belum diatur");
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
