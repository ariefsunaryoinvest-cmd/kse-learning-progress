"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { logAdminAction } from "@/lib/audit";
import { ensureParentAccount, linkStudentParent } from "@/lib/parent-accounts";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { gradeMatchesLevel, LEVELS, type EducationLevel } from "@/lib/types";

function back(kind: "e" | "ok", msg: string, path = "/admin/siswa"): never {
  redirect(`${path}?${kind}=${encodeURIComponent(msg)}`);
}

const schema = z.object({
  full_name: z.string().trim().min(2, "Nama minimal 2 huruf.").max(100),
  nickname: z.string().trim().max(50).optional(),
  education_level: z.enum(LEVELS as [EducationLevel, ...EducationLevel[]], { message: "Jenjang tidak valid." }),
  grade: z.coerce.number().int(),
  class_label: z.string().trim().max(50).optional(),
  school_name: z.string().trim().max(100).optional(),
  parent_name: z.string().trim().max(100).optional(),
  parent_username: z.string().trim().toLowerCase().max(30).optional(),
  parent_password: z.string().max(72).optional(),
});

export async function createStudent(formData: FormData) {
  const me = await requireRole("manager");
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return back("e", parsed.error.issues[0].message);
  const v = parsed.data;
  if (!gradeMatchesLevel(v.education_level, v.grade)) {
    return back("e", "Kelas tidak sesuai jenjang (PAUD = 0, SD 1–6, SMP 7–9, SMA 10–12).");
  }
  const admin = createAdminClient(); // service role: setelah requireRole("manager")

  // akun orang tua dulu, agar kesalahan username/password terdeteksi sebelum siswa dibuat
  let parentId: string | undefined;
  let parentNote = "";
  if (v.parent_username) {
    const r = await ensureParentAccount(admin, {
      username: v.parent_username, password: v.parent_password || undefined, fullName: v.parent_name || undefined,
    });
    if (r.error || !r.parentId) return back("e", r.error ?? "Gagal menyiapkan akun orang tua.");
    parentId = r.parentId;
    parentNote = r.created ? ` Akun orang tua "${v.parent_username}" dibuat.` : ` Dihubungkan ke akun orang tua "${v.parent_username}" yang sudah ada.`;
  }

  const { data: s, error } = await admin.from("students").insert({
    full_name: v.full_name, nickname: v.nickname || null, education_level: v.education_level,
    grade: v.grade, class_label: v.class_label || null, school_name: v.school_name || null,
  }).select("id").single();
  if (error || !s) return back("e", "Gagal menyimpan siswa. Coba lagi.");
  if (parentId && !(await linkStudentParent(admin, s.id, parentId))) {
    return back("e", "Siswa tersimpan, tetapi gagal dihubungkan ke orang tua. Hubungkan dari halaman detail siswa.");
  }
  await logAdminAction(me.id, "admin:create_student", "students", s.id, { full_name: v.full_name, parent_username: v.parent_username ?? null });
  revalidatePath("/admin/siswa");
  return back("ok", `Siswa ${v.full_name} ditambahkan.${parentNote}`);
}

// Membuat/menghubungkan akun orang tua, atau mengganti password-nya, dari halaman detail siswa.
export async function saveParentAccount(formData: FormData) {
  const me = await requireRole("manager");
  const studentId = String(formData.get("student_id") ?? "");
  const here = `/admin/siswa/${studentId}`;
  if (!/^[0-9a-f-]{36}$/i.test(studentId)) return back("e", "Siswa tidak valid.");
  const username = String(formData.get("username") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  if (!username) return back("e", "Isi username orang tua.", here);

  const admin = createAdminClient();
  const r = await ensureParentAccount(admin, {
    username, password: password || undefined, fullName: name || undefined, resetPassword: true,
  });
  if (r.error || !r.parentId) return back("e", r.error ?? "Gagal menyimpan akun orang tua.", here);
  if (!(await linkStudentParent(admin, studentId, r.parentId))) return back("e", "Gagal menghubungkan ke siswa.", here);
  await logAdminAction(me.id, "admin:save_parent_account", "parents", r.parentId, { username, created: !!r.created, password_changed: !!password });
  revalidatePath(here);
  return back("ok", r.created ? `Akun orang tua "${username}" dibuat dan dihubungkan.` : password ? `Akun "${username}" dihubungkan dan password diganti.` : `Akun "${username}" dihubungkan.`, here);
}

// "Hapus": permanen bila belum punya riwayat pertemuan; jika sudah ada, diarsipkan agar riwayat utuh.
export async function removeStudent(formData: FormData) {
  await requireRole("manager");
  const id = String(formData.get("id") ?? "");
  if (!id) return back("e", "Siswa tidak ditemukan.");
  const supabase = await createClient();
  const { count } = await supabase
    .from("learning_sessions").select("id", { count: "exact", head: true }).eq("student_id", id);
  if (!count) {
    const { error } = await supabase.from("students").delete().eq("id", id);
    if (error) return back("e", "Siswa tidak dapat dihapus. Coba arsipkan.");
    revalidatePath("/admin/siswa");
    return back("ok", "Siswa dihapus.");
  }
  const { error } = await supabase
    .from("students").update({ is_active: false, archived_at: new Date().toISOString() }).eq("id", id);
  if (error) return back("e", "Gagal mengarsipkan siswa.");
  revalidatePath("/admin/siswa");
  return back("ok", "Siswa sudah punya riwayat belajar, jadi diarsipkan (riwayat tetap tersimpan).");
}
