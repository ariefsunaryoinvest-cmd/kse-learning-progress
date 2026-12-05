"use server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { loginEmailCandidates, ROLE_HOME } from "@/lib/auth";
import type { Role } from "@/lib/types";

export async function login(_prev: { error?: string } | undefined, formData: FormData) {
  const id = String(formData.get("id") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!id || !password) return { error: "Isi kode/username atau email, dan password." };

  const supabase = await createClient();
  let user: { id: string } | null = null;
  for (const email of loginEmailCandidates(id)) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (!error && data.user) { user = data.user; break; }
  }
  if (!user) return { error: "Kode/username/email atau password salah." };

  const { data: profile } = await supabase
    .from("profiles").select("role, is_active").eq("id", user.id).single();
  if (!profile || !profile.is_active) {
    await supabase.auth.signOut();
    return { error: "Akun tidak aktif. Hubungi admin." };
  }
  redirect(ROLE_HOME[profile.role as Role]);
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
