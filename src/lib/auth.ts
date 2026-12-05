import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Profile, Role } from "@/lib/types";

// Tutor login dengan kode (mis. "UL"). Supabase Auth butuh email, jadi kode dipetakan ke email internal
// yang tidak pernah dikirimi surat. Ubah domain ini hanya sebelum akun tutor pertama dibuat.
export const TUTOR_EMAIL_DOMAIN = "kse-tutor.local";
export const tutorCodeToEmail = (code: string) => `${code.trim().toLowerCase()}@${TUTOR_EMAIL_DOMAIN}`;
// Orang tua login dengan username yang dibuat admin, dipetakan ke email internal seperti tutor.
export const PARENT_EMAIL_DOMAIN = "kse-ortu.local";
export const parentUsernameToEmail = (u: string) => `${u.trim().toLowerCase()}@${PARENT_EMAIL_DOMAIN}`;
// Input tanpa "@" dicoba sebagai kode tutor lalu sebagai username orang tua; dengan "@" dipakai sebagai email (admin).
export const loginEmailCandidates = (id: string): string[] => {
  const v = id.trim();
  return v.includes("@") ? [v.toLowerCase()] : [tutorCodeToEmail(v), parentUsernameToEmail(v)];
};

export const ROLE_HOME: Record<Role, string> = { manager: "/admin", tutor: "/tutor", parent: "/orangtua" };
export const ROLE_LABEL: Record<Role, string> = { manager: "Admin", tutor: "Tutor", parent: "Orang Tua" };

export async function getCurrentProfile(): Promise<Profile | null> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase.from("profiles").select("id, role, full_name, is_active").eq("id", user.id).single();
  return (data as Profile | null) ?? null;
}

// Dipanggil di layout dan DI AWAL setiap server action. Menolak peran yang salah.
export async function requireRole(role: Role): Promise<Profile> {
  const profile = await getCurrentProfile();
  if (!profile || !profile.is_active) redirect("/login");
  if (profile.role !== role) redirect(ROLE_HOME[profile.role]);
  return profile;
}
