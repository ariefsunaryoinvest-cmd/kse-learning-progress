import { notFound } from "next/navigation";
import { AssessmentForm } from "@/components/assessment-form";
import { Alert, Badge, Card, PageHeader, RecBadge, StatusBadge, fmtDate } from "@/components/ui";
import { requireRole } from "@/lib/auth";
import { loadBundle } from "@/lib/queries";
import { SCORE_LABEL } from "@/lib/scoring";
import { createClient } from "@/lib/supabase/server";

export default async function AssessmentDetail({
  params, searchParams,
}: { params: Promise<{ id: string }>; searchParams: Promise<{ e?: string; ok?: string }> }) {
  const { id } = await params;
  const { e, ok } = await searchParams;
  const profile = await requireRole("tutor");
  const supabase = await createClient();
  const [b, { data: tutor }] = await Promise.all([
    loadBundle(supabase, id),
    supabase.from("tutors").select("id").eq("profile_id", profile.id).single(),
  ]);
  if (!b || !b.session || !b.material || !b.student) notFound();
  const { assessment: a } = b;
  const editable = (a.status === "draft" || a.status === "revision") && a.tutor_id === tutor?.id;

  return (
    <>
      <PageHeader title={b.material.name} description={`${b.subject?.name ?? ""} · ${b.student.full_name} · ${fmtDate(b.session.session_date)}`}>
        <StatusBadge status={a.status} />
      </PageHeader>
      <div className="mb-4 space-y-3">
        {e && <Alert tone="error">{e}</Alert>}
        {ok && <Alert tone="ok">{ok}</Alert>}
        {a.status === "revision" && a.revision_reason && <Alert tone="warning">Dikembalikan admin untuk revisi: {a.revision_reason}</Alert>}
        {a.status === "pending" && <Alert tone="ok">Sudah dikirim dan menunggu persetujuan admin. Isi tidak bisa diubah sampai admin memutuskan.</Alert>}
      </div>

      {a.generated_description && (
        <Card className="mb-6">
          <h2 className="mb-2 text-base font-bold">Pratinjau deskripsi (dilihat orang tua setelah disetujui)</h2>
          <p className="whitespace-pre-line text-sm leading-relaxed text-ink">{a.generated_description}</p>
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4 text-sm">
            <span className="text-muted">Rekomendasi sistem:</span> <RecBadge rec={a.system_recommendation} />
          </div>
          {a.system_recommendation_reason && <p className="mt-2 text-sm text-charcoal">{a.system_recommendation_reason}</p>}
        </Card>
      )}

      {editable ? (
        <Card>
          <h2 className="mb-4 text-base font-bold">Ubah penilaian</h2>
          <AssessmentForm studentId={a.student_id} subjectId={b.material.subject_id} materialId={a.material_id}
            sessionDate={b.session.session_date} duration={b.session.duration_minutes?.toString() ?? ""}
            indicators={b.indicators}
            initial={{ assessmentId: a.id, followup_solution: a.followup_solution }} />
        </Card>
      ) : (
        <Card className="space-y-3">
          <h2 className="text-base font-bold">Skor</h2>
          {b.indicators.map((i) => (
            <div key={i.id} className="flex items-start justify-between gap-3 border-b border-line pb-3 last:border-0 last:pb-0">
              <p className="text-sm">{i.description}</p>
              <Badge tone="lavender">{i.score ?? "—"}{i.score ? ` · ${SCORE_LABEL[i.score]}` : ""}</Badge>
            </div>
          ))}
        </Card>
      )}
    </>
  );
}
