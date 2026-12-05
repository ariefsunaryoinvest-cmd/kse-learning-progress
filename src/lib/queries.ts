import type { SupabaseClient } from "@supabase/supabase-js";
import { meanScore, type IndicatorScore } from "@/lib/scoring";

export interface AssessmentRow {
  id: string; status: "draft" | "pending" | "revision" | "approved";
  session_id: string; student_id: string; tutor_id: string; material_id: string;
  mastered_notes: string | null; difficulties: string | null; followup_solution: string | null; tutor_notes: string | null;
  generated_description: string | null;
  tutor_recommendation: string | null; tutor_recommendation_reason: string | null;
  system_recommendation: string | null; system_recommendation_reason: string | null;
  final_recommendation: string | null; final_recommendation_reason: string | null;
  revision_reason: string | null; created_at: string; submitted_at: string | null; approved_at: string | null;
}
export interface EnrichedRow extends AssessmentRow {
  student_name: string; tutor_code: string; tutor_name: string; material_name: string; subject_name: string; session_date: string;
}

export const ASSESSMENT_COLUMNS =
  "id, status, session_id, student_id, tutor_id, material_id, mastered_notes, difficulties, followup_solution, tutor_notes, generated_description, tutor_recommendation, tutor_recommendation_reason, system_recommendation, system_recommendation_reason, final_recommendation, final_recommendation_reason, revision_reason, created_at, submitted_at, approved_at";

const uniq = (xs: string[]) => Array.from(new Set(xs));

export async function enrich(supabase: SupabaseClient, rows: AssessmentRow[]): Promise<EnrichedRow[]> {
  if (rows.length === 0) return [];
  const [st, tu, ma, se, su] = await Promise.all([
    supabase.from("students").select("id, full_name").in("id", uniq(rows.map((r) => r.student_id))),
    supabase.from("tutors").select("id, tutor_code, display_name").in("id", uniq(rows.map((r) => r.tutor_id))),
    supabase.from("learning_materials").select("id, name, subject_id").in("id", uniq(rows.map((r) => r.material_id))),
    supabase.from("learning_sessions").select("id, session_date").in("id", uniq(rows.map((r) => r.session_id))),
    supabase.from("subjects").select("id, name"),
  ]);
  const S = new Map((st.data ?? []).map((x: any) => [x.id, x.full_name]));
  const T = new Map((tu.data ?? []).map((x: any) => [x.id, x]));
  const M = new Map((ma.data ?? []).map((x: any) => [x.id, x]));
  const D = new Map((se.data ?? []).map((x: any) => [x.id, x.session_date]));
  const U = new Map((su.data ?? []).map((x: any) => [x.id, x.name]));
  return rows.map((r) => {
    const m: any = M.get(r.material_id);
    return {
      ...r,
      student_name: S.get(r.student_id) ?? "—",
      tutor_code: (T.get(r.tutor_id) as any)?.tutor_code ?? "—",
      tutor_name: (T.get(r.tutor_id) as any)?.display_name ?? "Tutor",
      material_name: m?.name ?? "—",
      subject_name: (m && U.get(m.subject_id)) ?? "—",
      session_date: D.get(r.session_id) ?? "",
    };
  });
}

export async function loadBundle(supabase: SupabaseClient, id: string) {
  const { data: a } = await supabase.from("assessments").select(ASSESSMENT_COLUMNS).eq("id", id).maybeSingle();
  if (!a) return null;
  const assessment = a as unknown as AssessmentRow;
  const [ses, stu, mat, ind, det] = await Promise.all([
    supabase.from("learning_sessions").select("id, session_date, duration_minutes").eq("id", assessment.session_id).single(),
    supabase.from("students").select("id, full_name, nickname, education_level, grade, class_label").eq("id", assessment.student_id).single(),
    supabase.from("learning_materials").select("id, name, subject_id").eq("id", assessment.material_id).single(),
    supabase.from("assessment_indicators").select("id, description, is_core, is_prerequisite, sort_order, is_active")
      .eq("material_id", assessment.material_id).order("sort_order"),
    supabase.from("assessment_details").select("indicator_id, score, note").eq("assessment_id", id),
  ]);
  const { data: subj } = mat.data
    ? await supabase.from("subjects").select("id, name").eq("id", (mat.data as any).subject_id).single()
    : { data: null };
  const scoreMap = new Map((det.data ?? []).map((d: any) => [d.indicator_id, d.score as number]));
  // indikator nonaktif tetap tampil bila sudah pernah diberi skor
  const indicators: IndicatorScore[] = (ind.data ?? [])
    .filter((i: any) => i.is_active || scoreMap.has(i.id))
    .map((i: any) => ({
      id: i.id, description: i.description, is_core: i.is_core, is_prerequisite: i.is_prerequisite,
      score: scoreMap.get(i.id) ?? null,
    }));
  return {
    assessment,
    session: ses.data as { id: string; session_date: string; duration_minutes: number | null } | null,
    student: stu.data as any,
    material: mat.data as { id: string; name: string; subject_id: string } | null,
    subject: subj as { id: string; name: string } | null,
    indicators,
  };
}

// Rata-rata skor per penilaian dari baris v_assessment_scores (hanya untuk tampilan tren, bukan dasar rekomendasi).
export function meanByAssessment(rows: { assessment_id: string; session_date: string; score: number }[]) {
  const g = new Map<string, { date: string; scores: number[] }>();
  rows.forEach((r) => {
    const e = g.get(r.assessment_id) ?? { date: r.session_date, scores: [] };
    e.scores.push(r.score);
    g.set(r.assessment_id, e);
  });
  return Array.from(g.entries())
    .map(([id, v]) => ({ id, date: v.date, mean: meanScore(v.scores) as number }))
    .sort((a, b) => a.date.localeCompare(b.date));
}
