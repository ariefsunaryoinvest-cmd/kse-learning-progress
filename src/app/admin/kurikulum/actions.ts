"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { createMaterialWithIndicators } from "@/lib/curriculum";
import { UUID_RE } from "@/lib/date";
import { createClient } from "@/lib/supabase/server";

function back(kind: "e" | "ok", msg: string): never {
  redirect(`/admin/kurikulum?${kind}=${encodeURIComponent(msg)}`);
}
const f = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();

export async function createMaterial(formData: FormData) {
  await requireRole("manager");
  const subjectId = f(formData, "subject_id");
  if (!UUID_RE.test(subjectId)) back("e", "Pilih mata pelajaran.");
  const phase = f(formData, "phase_id");
  const supabase = await createClient();
  const r = await createMaterialWithIndicators(supabase, {
    subject_id: subjectId, phase_id: phase ? Number(phase) : null, name: f(formData, "name"), indicatorsText: f(formData, "indicators"),
  });
  if (r.error) back("e", r.error);
  revalidatePath("/admin/kurikulum");
  back("ok", "Materi dan indikator disimpan (status: belum diverifikasi).");
}

export async function verifyMaterial(formData: FormData) {
  await requireRole("manager");
  const id = f(formData, "id");
  if (!UUID_RE.test(id)) back("e", "Materi tidak valid.");
  const supabase = await createClient();
  const a = await supabase.from("learning_materials").update({ verification_status: "terverifikasi" }).eq("id", id);
  const b = await supabase.from("assessment_indicators").update({ verification_status: "terverifikasi" }).eq("material_id", id);
  if (a.error || b.error) back("e", "Gagal memverifikasi.");
  revalidatePath("/admin/kurikulum");
  back("ok", "Materi dan indikatornya ditandai terverifikasi.");
}

export async function deactivateMaterial(formData: FormData) {
  await requireRole("manager");
  const id = f(formData, "id");
  if (!UUID_RE.test(id)) back("e", "Materi tidak valid.");
  const supabase = await createClient();
  const { error } = await supabase.from("learning_materials").update({ is_active: false }).eq("id", id);
  if (error) back("e", "Gagal menonaktifkan materi.");
  revalidatePath("/admin/kurikulum");
  back("ok", "Materi dinonaktifkan (penilaian lama tetap tersimpan).");
}
