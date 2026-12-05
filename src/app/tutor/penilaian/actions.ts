"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { createMaterialWithIndicators } from "@/lib/curriculum";
import { isValidDate, todayJakarta, UUID_RE } from "@/lib/date";
import { meanByAssessment } from "@/lib/queries";
import { describeAssessment, recommend, type IndicatorScore } from "@/lib/scoring";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

function go(path: string, kind: "e" | "ok", msg: string): never {
  redirect(`${path}${path.includes("?") ? "&" : "?"}${kind}=${encodeURIComponent(msg)}`);
}
const field = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();

export async function saveAssessment(formData: FormData) {
  const me = await requireRole("tutor");
  const supabase = await createClient();
  const g = (k: string) => field(formData, k);

  const intent = g("intent") === "submit" ? "submit" : "draft";
  const studentId = g("student_id"), materialId = g("material_id"), subjectId = g("subject_id");
  const date = g("session_date"), durRaw = g("duration"), existingId = g("assessment_id");
  const back = existingId
    ? `/tutor/penilaian/${existingId}`
    : `/tutor/penilaian/baru?siswa=${studentId}&tgl=${date}&durasi=${durRaw}&mapel=${subjectId}&materi=${materialId}`;

  if (![studentId, materialId].every((v) => UUID_RE.test(v)) || (existingId && !UUID_RE.test(existingId))) go("/tutor", "e", "Data tidak valid.");
  if (!isValidDate(date)) go(back, "e", "Tanggal pertemuan tidak valid.");
  if (date > todayJakarta()) go(back, "e", "Tanggal pertemuan tidak boleh di masa depan.");
  const duration = durRaw ? Number(durRaw) : null;
  if (duration !== null && (!Number.isInteger(duration) || duration < 1 || duration > 480)) go(back, "e", "Durasi harus 1–480 menit.");

  const { data: tutor } = await supabase.from("tutors").select("id").eq("profile_id", me.id).single();
  if (!tutor) go("/tutor", "e", "Data tutor tidak ditemukan.");

  // --- pertemuan: satu pertemuan per siswa + tutor + tanggal; materi lain di hari yang sama memakai pertemuan yang sama
  let sessionId = "";
  if (existingId) {
    const { data: a } = await supabase.from("assessments").select("id, session_id, status").eq("id", existingId).maybeSingle();
    if (!a) go("/tutor", "e", "Penilaian tidak ditemukan.");
    if (a.status !== "draft" && a.status !== "revision") go(back, "e", "Penilaian ini tidak dapat diubah lagi.");
    sessionId = a.session_id;
  } else {
    const { data: ses } = await supabase.from("learning_sessions").select("id")
      .eq("student_id", studentId).eq("tutor_id", tutor.id).eq("session_date", date)
      .order("created_at").limit(1).maybeSingle();
    if (ses) sessionId = ses.id;
    else {
      const { data: created, error } = await supabase.from("learning_sessions")
        .insert({ student_id: studentId, tutor_id: tutor.id, session_date: date, duration_minutes: duration })
        .select("id").single();
      if (error || !created) go(back, "e", "Gagal membuat pertemuan. Pastikan siswa ini ditugaskan kepada Anda.");
      sessionId = created.id;
    }
  }

  // --- isi penilaian
  const content = { followup_solution: g("followup_solution").slice(0, 300) || null };
  let assessmentId = existingId;
  if (existingId) {
    const { error } = await supabase.from("assessments").update(content).eq("id", existingId);
    if (error) go(back, "e", error.message);
  } else {
    const { data: ins, error } = await supabase.from("assessments")
      .insert({ session_id: sessionId, student_id: studentId, tutor_id: tutor.id, material_id: materialId, ...content })
      .select("id").single();
    if (error || !ins) {
      go(back, "e", error?.code === "23505"
        ? "Materi ini sudah dinilai pada pertemuan tanggal tersebut. Buka dari Riwayat untuk melanjutkannya."
        : "Gagal menyimpan penilaian.");
    }
    assessmentId = ins.id;
  }

  // --- skor per indikator
  const { data: inds } = await supabase.from("assessment_indicators")
    .select("id, description, is_core, is_prerequisite").eq("material_id", materialId).eq("is_active", true).order("sort_order");
  const items: IndicatorScore[] = (inds ?? []).map((i: any) => {
    const n = Number(formData.get(`score_${i.id}`));
    return { ...i, score: Number.isInteger(n) && n >= 1 && n <= 5 ? n : null };
  });
  const scored = items.filter((i) => i.score != null);
  if (scored.length) {
    const { error } = await supabase.from("assessment_details").upsert(
      scored.map((i) => ({ assessment_id: assessmentId, indicator_id: i.id, score: i.score })),
      { onConflict: "assessment_id,indicator_id" },
    );
    if (error) go(`/tutor/penilaian/${assessmentId}`, "e", error.message);
  }
  const blank = items.filter((i) => i.score == null).map((i) => i.id);
  if (blank.length) await supabase.from("assessment_details").delete().eq("assessment_id", assessmentId).in("indicator_id", blank);

  // --- deskripsi otomatis + rekomendasi sistem (ditulis server; tutor tidak bisa mengubahnya)
  const rec = recommend(items);
  const [{ data: stu }, { data: mat }, { data: hist }] = await Promise.all([
    supabase.from("students").select("full_name, nickname").eq("id", studentId).single(),
    supabase.from("learning_materials").select("name").eq("id", materialId).single(),
    supabase.from("v_assessment_scores").select("assessment_id, session_date, score")
      .eq("student_id", studentId).eq("material_id", materialId).lt("session_date", date),
  ]);
  const series = meanByAssessment((hist ?? []) as any);
  const description = describeAssessment({
    studentName: (stu?.nickname || stu?.full_name?.split(" ")[0] || "Siswa") as string,
    materialName: mat?.name ?? "",
    items, previousMean: series.length ? series[series.length - 1].mean : null,
    followup: content.followup_solution,
  });
  const { error: sysErr } = await createAdminClient().from("assessments").update({
    generated_description: description,
    system_recommendation: rec.category,
    system_recommendation_reason: rec.reason,
  }).eq("id", assessmentId);
  if (sysErr) go(`/tutor/penilaian/${assessmentId}`, "e", "Draft tersimpan, tetapi pratinjau gagal dibuat. Coba simpan lagi.");

  const detail = `/tutor/penilaian/${assessmentId}`;
  revalidatePath("/tutor");
  if (intent === "draft") go(detail, "ok", "Draft tersimpan. Periksa pratinjau di bawah.");

  // --- kirim untuk persetujuan
  if (blank.length) go(detail, "e", "Beri skor pada semua indikator sebelum mengirim.");
  const { error: subErr } = await supabase.from("assessments").update({ status: "pending" }).eq("id", assessmentId);
  if (subErr) go(detail, "e", subErr.message);
  go("/tutor", "ok", "Penilaian dikirim dan menunggu persetujuan admin.");
}

export async function createMaterialTutor(formData: FormData) {
  await requireRole("tutor");
  const g = (k: string) => field(formData, k);
  const studentId = g("student_id"), subjectId = g("subject_id"), date = g("tgl"), dur = g("durasi");
  if (![studentId, subjectId].every((v) => UUID_RE.test(v))) go("/tutor", "e", "Data tidak valid.");
  const base = `/tutor/penilaian/baru?siswa=${studentId}&tgl=${date}&durasi=${dur}&mapel=${subjectId}`;
  const supabase = await createClient();
  const r = await createMaterialWithIndicators(supabase, {
    subject_id: subjectId, phase_id: null, name: g("name"), indicatorsText: g("indicators"),
  });
  if (r.error || !r.id) go(base, "e", r.error ?? "Gagal membuat materi.");
  go(`${base}&materi=${r.id}`, "ok", "Materi baru dibuat dan menunggu verifikasi admin. Lanjutkan menilai.");
}
