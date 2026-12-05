"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireRole, tutorCodeToEmail } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { logAdminAction } from "@/lib/audit";

const back = (kind: "e" | "ok", msg: string): never =>
  redirect(`/admin/tutor?${kind}=${encodeURIComponent(msg)}`);

const passwordSchema = z.string().min(8, "Password minimal 8 karakter.").max(72, "Password maksimal 72 karakter.");

const createSchema = z.object({
  code: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{2,10}$/, "Kode tutor: 2–10 huruf/angka tanpa spasi (mis. UL)."),
  name: z.string().trim().min(2, "Nama minimal 2 huruf.").max(80),
  password: passwordSchema,
});

// Setiap action memakai service role (melewati RLS) → WAJIB diawali requireRole("manager").
export async function createTutor(formData: FormData) {
  const me = await requireRole("manager");
  const parsed = createSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return back("e", parsed.error.issues[0].message);
  const { code, name, password } = parsed.data;

  const admin = createAdminClient();
  const { data: dup } = await admin.from("tutors").select("id").eq("tutor_code", code).maybeSingle();
  if (dup) return back("e", `Kode ${code} sudah dipakai tutor lain.`);

  const { data, error } = await admin.auth.admin.createUser({
    email: tutorCodeToEmail(code), password, email_confirm: true,
  });
  if (error || !data.user) return back("e", "Gagal membuat akun tutor. Periksa kode dan password.");

  const uid = data.user.id;
  const p = await admin.from("profiles").insert({ id: uid, role: "tutor", full_name: name });
  const t = p.error ? null : await admin.from("tutors").insert({ profile_id: uid, tutor_code: code, display_name: name });
  if (p.error || t?.error) {
    await admin.auth.admin.deleteUser(uid); // batalkan agar tidak ada akun yatim
    return back("e", "Gagal menyimpan data tutor. Tidak ada akun yang dibuat.");
  }
  await logAdminAction(me.id, "admin:create_tutor", "tutors", null, { tutor_code: code, display_name: name });
  revalidatePath("/admin/tutor");
  return back("ok", `Tutor ${code} (${name}) dibuat. Berikan kode dan password kepada tutor.`);
}

export async function resetTutorPassword(formData: FormData) {
  const me = await requireRole("manager");
  const tutorId = String(formData.get("tutor_id") ?? "");
  const pw = passwordSchema.safeParse(formData.get("password"));
  if (!pw.success) return back("e", pw.error.issues[0].message);

  const admin = createAdminClient();
  const { data: tutor } = await admin.from("tutors").select("profile_id, tutor_code").eq("id", tutorId).single();
  if (!tutor) return back("e", "Tutor tidak ditemukan.");
  const { error } = await admin.auth.admin.updateUserById(tutor.profile_id, { password: pw.data });
  if (error) return back("e", "Gagal mengganti password.");
  await logAdminAction(me.id, "admin:reset_tutor_password", "tutors", tutorId, { tutor_code: tutor.tutor_code });
  return back("ok", `Password tutor ${tutor.tutor_code} diganti.`);
}

// "Hapus" tutor: permanen bila belum pernah mencatat pertemuan; jika sudah, diarsipkan (login diblokir,
// riwayat pertemuan tetap ada sebagai bukti kerja).
export async function removeTutor(formData: FormData) {
  const me = await requireRole("manager");
  const tutorId = String(formData.get("tutor_id") ?? "");
  const admin = createAdminClient();
  const { data: tutor } = await admin.from("tutors").select("profile_id, tutor_code").eq("id", tutorId).single();
  if (!tutor) return back("e", "Tutor tidak ditemukan.");

  const { count } = await admin
    .from("learning_sessions").select("id", { count: "exact", head: true }).eq("tutor_id", tutorId);

  if (!count) {
    const { error } = await admin.auth.admin.deleteUser(tutor.profile_id); // cascade: profiles → tutors
    if (error) return back("e", "Gagal menghapus tutor.");
    await logAdminAction(me.id, "admin:delete_tutor", "tutors", tutorId, { tutor_code: tutor.tutor_code });
    revalidatePath("/admin/tutor");
    return back("ok", `Tutor ${tutor.tutor_code} dihapus.`);
  }

  const now = new Date().toISOString();
  const [a, b, c] = await Promise.all([
    admin.from("tutors").update({ is_active: false, archived_at: now }).eq("id", tutorId),
    admin.from("profiles").update({ is_active: false }).eq("id", tutor.profile_id),
    admin.auth.admin.updateUserById(tutor.profile_id, { ban_duration: "876000h" }),
  ]);
  if (a.error || b.error || c.error) return back("e", "Gagal mengarsipkan tutor.");
  await logAdminAction(me.id, "admin:archive_tutor", "tutors", tutorId, { tutor_code: tutor.tutor_code });
  revalidatePath("/admin/tutor");
  return back("ok", `Tutor ${tutor.tutor_code} sudah punya riwayat pertemuan, jadi diarsipkan (tidak bisa login, riwayat tetap ada).`);
}

// Mengatur siswa mana yang boleh dinilai tutor ini. Penugasan yang dilepas hanya diberi tanggal akhir (riwayat tetap).
export async function saveAssignments(formData: FormData) {
  await requireRole("manager");
  const tutorId = String(formData.get("tutor_id") ?? "");
  const here = `/admin/tutor/${tutorId}`;
  if (!/^[0-9a-f-]{36}$/i.test(tutorId)) return back("e", "Tutor tidak valid.");
  const selected = new Set(formData.getAll("student_ids").map(String));

  const supabase = await createClient();
  const { data: rows } = await supabase.from("tutor_students").select("id, student_id, ended_at").eq("tutor_id", tutorId);
  const existing = new Set((rows ?? []).map((r) => r.student_id));
  const toInsert = Array.from(selected).filter((sid) => !existing.has(sid)).map((student_id) => ({ tutor_id: tutorId, student_id }));
  const toEnd = (rows ?? []).filter((r) => !selected.has(r.student_id) && r.ended_at == null).map((r) => r.id);
  const toReopen = (rows ?? []).filter((r) => selected.has(r.student_id) && r.ended_at != null).map((r) => r.id);

  const results = await Promise.all([
    toInsert.length ? supabase.from("tutor_students").insert(toInsert) : null,
    toEnd.length ? supabase.from("tutor_students").update({ ended_at: new Date().toISOString() }).in("id", toEnd) : null,
    toReopen.length ? supabase.from("tutor_students").update({ ended_at: null }).in("id", toReopen) : null,
  ]);
  if (results.some((r) => r?.error)) redirect(`${here}?e=${encodeURIComponent("Gagal menyimpan penugasan.")}`);
  revalidatePath(here);
  redirect(`${here}?ok=${encodeURIComponent(`Penugasan disimpan (${selected.size} siswa).`)}`);
}
