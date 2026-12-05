import { notFound } from "next/navigation";
import { Badge, Card, PageHeader, fmtDate } from "@/components/ui";
import { ProgressChart } from "@/components/progress-chart";
import { requireRole } from "@/lib/auth";
import { ASSESSMENT_COLUMNS, enrich, meanByAssessment, type AssessmentRow } from "@/lib/queries";
import { createClient } from "@/lib/supabase/server";

// Bahasa untuk orang tua: tidak menyudutkan anak, fokus pada langkah berikutnya.
const REC: Record<string, { tone: "success" | "warning" | "lavender"; label: string }> = {
  lanjut: { tone: "success", label: "Siap lanjut ke materi berikutnya" },
  penguatan: { tone: "warning", label: "Perlu latihan tambahan" },
  mengulang: { tone: "lavender", label: "Materi akan diperkuat ulang bersama tutor" },
};

export default async function ChildProgress({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireRole("parent");
  const supabase = await createClient(); // RLS: hanya anak sendiri dan hanya penilaian yang sudah disetujui
  const { data: child } = await supabase.from("students")
    .select("id, full_name, nickname, education_level, grade, class_label").eq("id", id).maybeSingle();
  if (!child) notFound();

  const [{ data: a }, { data: sc }] = await Promise.all([
    supabase.from("assessments").select(ASSESSMENT_COLUMNS).eq("student_id", id).eq("status", "approved").limit(150),
    supabase.from("v_assessment_scores").select("assessment_id, material_id, session_date, score").eq("student_id", id),
  ]);
  const rows = (await enrich(supabase, (a ?? []) as unknown as AssessmentRow[]))
    .sort((x, y) => y.session_date.localeCompare(x.session_date));

  const scores = (sc ?? []) as { assessment_id: string; material_id: string; session_date: string; score: number }[];
  const materials = Array.from(new Set(scores.map((s) => s.material_id)));
  const charts = materials.map((mid) => {
    const r = rows.find((x) => x.material_id === mid);
    return { mid, title: r ? `${r.subject_name} · ${r.material_name}` : "Materi", series: meanByAssessment(scores.filter((s) => s.material_id === mid)) };
  }).filter((c) => c.series.length > 0);

  return (
    <>
      <PageHeader title={child.nickname || child.full_name}
        description={`${child.full_name} · ${child.education_level}${child.education_level === "PAUD" ? "" : ` kelas ${child.grade}`}${child.class_label ? ` (${child.class_label})` : ""}`} />

      {rows.length === 0 ? (
        <Card><p className="text-sm text-muted">Belum ada penilaian yang dipublikasikan. Penilaian akan muncul di sini setelah disetujui oleh KSE.</p></Card>
      ) : (
        <>
          <section className="mb-8">
            <h2 className="mb-3 text-base font-bold">Grafik perkembangan</h2>
            <p className="mb-3 text-xs text-muted">Angka 1–5 adalah rata-rata skor kemampuan pada tiap pertemuan.</p>
            <div className="space-y-4">
              {charts.map((c) => (
                <Card key={c.mid}>
                  <p className="mb-2 text-sm font-semibold">{c.title}</p>
                  <ProgressChart points={c.series.map((p) => ({ label: new Date(p.date + "T00:00:00").toLocaleDateString("id-ID", { day: "numeric", month: "numeric" }), value: p.mean }))} />
                </Card>
              ))}
            </div>
          </section>

          <section>
            <h2 className="mb-3 text-base font-bold">Riwayat pertemuan</h2>
            <div className="space-y-4">
              {rows.map((r) => (
                <Card key={r.id}>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold">{r.material_name}</p>
                      <p className="text-xs text-muted">{r.subject_name} · {fmtDate(r.session_date)} · Tutor {r.tutor_name}</p>
                    </div>
                    {r.final_recommendation && REC[r.final_recommendation] && (
                      <Badge tone={REC[r.final_recommendation].tone}>{REC[r.final_recommendation].label}</Badge>
                    )}
                  </div>
                  <p className="mt-3 whitespace-pre-line text-sm leading-relaxed">{r.generated_description}</p>
                  {r.final_recommendation_reason && (
                    <p className="mt-3 rounded-xl bg-lavender-soft p-3 text-sm text-charcoal">{r.final_recommendation_reason}</p>
                  )}
                </Card>
              ))}
            </div>
          </section>
        </>
      )}
    </>
  );
}
