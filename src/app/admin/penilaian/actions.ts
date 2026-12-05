"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { UUID_RE } from "@/lib/date";
import { REC_VALUES } from "@/lib/scoring";
import { createClient } from "@/lib/supabase/server";

function go(id: string, kind: "e" | "ok", msg: string): never {
  redirect(`/admin/penilaian/${id}?${kind}=${encodeURIComponent(msg)}`);
}
const field = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();

export async function approveAssessment(formData: FormData) {
  await requireRole("manager");
  const id = field(formData, "id");
  if (!UUID_RE.test(id)) redirect("/admin/penilaian");
  const rec = field(formData, "final_recommendation");
  const reason = field(formData, "final_recommendation_reason");
  if (!(REC_VALUES as string[]).includes(rec)) go(id, "e", "Pilih rekomendasi akhir.");
  if (!reason) go(id, "e", "Isi alasan rekomendasi (akan ditampilkan kepada orang tua).");

  const supabase = await createClient(); // atas nama admin: aturan status & audit ditegakkan database
  const { error } = await supabase.from("assessments")
    .update({ status: "approved", final_recommendation: rec, final_recommendation_reason: reason }).eq("id", id);
  if (error) go(id, "e", error.message);
  revalidatePath("/admin/penilaian");
  go(id, "ok", "Penilaian disetujui dan dipublikasikan.");
}

export async function requestRevision(formData: FormData) {
  await requireRole("manager");
  const id = field(formData, "id");
  if (!UUID_RE.test(id)) redirect("/admin/penilaian");
  const reason = field(formData, "revision_reason");
  if (!reason) go(id, "e", "Alasan revisi wajib diisi agar tutor tahu apa yang diperbaiki.");

  const supabase = await createClient();
  const { error } = await supabase.from("assessments")
    .update({ status: "revision", revision_reason: reason }).eq("id", id);
  if (error) go(id, "e", error.message);
  revalidatePath("/admin/penilaian");
  go(id, "ok", "Penilaian dikembalikan ke tutor untuk revisi.");
}
