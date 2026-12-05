import "server-only";
import { randomInt } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { parentUsernameToEmail } from "@/lib/auth";

export const USERNAME_RE = /^[a-z0-9._-]{4,30}$/;
const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789"; // tanpa karakter yang mudah tertukar (i, l, o, 0, 1)
export const generatePassword = (len = 8) =>
  Array.from({ length: len }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");

export interface ParentResult {
  parentId?: string; profileId?: string; created?: boolean; password?: string; error?: string;
}

// Membuat akun orang tua (atau memakai yang sudah ada). Hanya dipanggil dari server SETELAH pemeriksaan peran manager.
export async function ensureParentAccount(
  admin: SupabaseClient,
  v: { username: string; password?: string; fullName?: string; resetPassword?: boolean; generate?: boolean },
): Promise<ParentResult> {
  const username = v.username.trim().toLowerCase();
  if (!USERNAME_RE.test(username)) {
    return { error: "Username 4–30 karakter: huruf kecil, angka, titik, strip, atau garis bawah." };
  }
  const { data: ex } = await admin.from("parents").select("id, profile_id").eq("username", username).maybeSingle();
  if (ex) {
    if (v.resetPassword && v.password) {
      if (v.password.length < 8) return { error: "Password minimal 8 karakter." };
      const { error } = await admin.auth.admin.updateUserById(ex.profile_id, { password: v.password });
      if (error) return { error: "Gagal mengganti password." };
    }
    return { parentId: ex.id, profileId: ex.profile_id, created: false };
  }
  const password = v.password || (v.generate ? generatePassword() : "");
  if (!password) return { error: "Password wajib diisi untuk akun orang tua baru." };
  if (password.length < 8) return { error: "Password minimal 8 karakter." };

  const { data, error } = await admin.auth.admin.createUser({
    email: parentUsernameToEmail(username), password, email_confirm: true,
  });
  if (error || !data.user) return { error: "Gagal membuat akun orang tua." };
  const uid = data.user.id;
  const p = await admin.from("profiles").insert({ id: uid, role: "parent", full_name: v.fullName?.trim() || `Orang tua ${username}` });
  const pa = p.error ? null : await admin.from("parents").insert({ profile_id: uid, username }).select("id").single();
  if (p.error || !pa || pa.error || !pa.data) {
    await admin.auth.admin.deleteUser(uid); // batalkan agar tidak ada akun yatim
    return { error: "Gagal menyimpan data orang tua." };
  }
  return { parentId: pa.data.id, profileId: uid, created: true, password };
}

export async function linkStudentParent(admin: SupabaseClient, studentId: string, parentId: string) {
  const { error } = await admin.from("student_parents")
    .upsert({ student_id: studentId, parent_id: parentId }, { onConflict: "student_id,parent_id", ignoreDuplicates: true });
  return !error;
}
