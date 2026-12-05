import Link from "next/link";
import { notFound } from "next/navigation";
import { Alert, Badge, Button, Card, Field, PageHeader, RecBadge, Select, StatusBadge, Textarea, fmtDate } from "@/components/ui";
import { loadBundle } from "@/lib/queries";
import { REC_LABEL, REC_VALUES, SCORE_LABEL } from "@/lib/scoring";
import { createClient } from "@/lib/supabase/server";
import { approveAssessment, requestRevision } from "../actions";

const ACTION_LABEL: Record<string, string> = {
  submitted: "Dikirim tutor", approved: "Disetujui", revision_requested: "Dikembalikan untuk revisi",
};

export default async function AssessmentReview({
  params, searchParams,
}: { params: Promise<{ id: string }>; searchParams: Promise<{ e?: string; ok?: string }> }) {
  const { id } = await params;
  const { e, ok } = await searchParams;
  const supabase = await createClient();
  const b = await loadBundle(supabase, id);
  if (!b || !b.session || !b.material || !b.student) notFound();
  const a = b.assessment;

  const [{ data: tutor }, { data: logs }] = await Promise.all([
    supabase.from("tutors").select("tutor_code, display_name").eq("id", a.tutor_id).single(),
    supabase.from("assessment_approvals").select("action, actor_id, reason, created_at").eq("assessment_id", id).order("created_at"),
  ]);
  const actorIds = Array.from(new Set((logs ?? []).map((l: any) => l.actor_id).filter(Boolean)));
  const { data: actors } = actorIds.length
    ? await supabase.from("profiles").select("id, full_name").in("id", actorIds)
    : { data: [] as any[] };
  const actorName = new Map((actors ?? []).map((x: any) => [x.id, x.full_name]));

  const defaultRec = a.final_recommendation ?? a.tutor_recommendation ?? a.system_recommendation ?? "";
  const defaultReason = a.final_recommendation_reason
    ?? (a.tutor_recommendation && a.tutor_recommendation !== a.system_recommendation ? a.tutor_recommendation_reason : a.system_recommendation_reason)
    ?? "";

  return (
    <>
      <PageHeader title={b.material.name} description={`${b.subject?.name ?? ""} · ${fmtDate(b.session.session_date)}${b.session.duration_minutes ? ` · ${b.session.duration_minutes} menit` : ""}`}>
        <StatusBadge status={a.status} />
      </PageHeader>
      <div className="mb-4 space-y-3">
        {e && <Alert tone="error">{e}</Alert>}
        {ok && <Alert tone="ok">{ok}</Alert>}
        <Link href="/admin/penilaian" className="text-sm font-semibold text-turquoise-dark">← Kembali ke Pusat Verifikasi</Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <p className="text-sm text-muted">Siswa</p>
            <p className="font-semibold">
              <Link className="text-turquoise-dark" href={`/admin/siswa/${b.student.id}`}>{b.student.full_name}</Link>
              <span className="ml-2 text-xs font-normal text-muted">{b.student.education_level}{b.student.education_level === "PAUD" ? "" : ` ${b.student.grade}`}</span>
            </p>
            <p className="mt-3 text-sm text-muted">Tutor</p>
            <p className="font-semibold">{tutor?.display_name} <Badge tone="lavender">{tutor?.tutor_code}</Badge></p>
          </Card>

          <Card className="space-y-3">
            <h2 className="text-base font-bold">Skor per indikator</h2>
            {b.indicators.map((i) => (
              <div key={i.id} className="flex items-start justify-between gap-3 border-b border-line pb-3 last:border-0 last:pb-0">
                <p className="text-sm">{i.description}{i.is_prerequisite && <span className="ml-2 text-xs text-muted">(prasyarat)</span>}</p>
                <Badge tone={i.score == null ? "neutral" : i.score >= 4 ? "success" : i.score === 3 ? "warning" : "danger"}>
                  {i.score ?? "—"}{i.score ? ` · ${SCORE_LABEL[i.score]}` : ""}
                </Badge>
              </div>
            ))}
          </Card>

          <Card>
            <h2 className="mb-2 text-base font-bold">Deskripsi untuk orang tua</h2>
            <p className="whitespace-pre-line text-sm leading-relaxed">{a.generated_description ?? "Belum ada deskripsi."}</p>
          </Card>

          <Card className="space-y-3 text-sm">
            <h2 className="text-base font-bold">Saran tutor</h2>
            <p>{a.followup_solution || "—"}</p>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="space-y-3 text-sm">
            <h2 className="text-base font-bold">Rekomendasi</h2>
            <div><p className="text-xs text-muted">Sistem</p><RecBadge rec={a.system_recommendation} /><p className="mt-1">{a.system_recommendation_reason}</p></div>
            {a.final_recommendation && (
              <div><p className="text-xs text-muted">Keputusan admin</p><RecBadge rec={a.final_recommendation} /><p className="mt-1">{a.final_recommendation_reason}</p></div>
            )}
          </Card>

          {a.status === "pending" && (
            <Card>
              <h2 className="mb-3 text-base font-bold">Setujui penilaian</h2>
              <form action={approveAssessment} className="space-y-3">
                <input type="hidden" name="id" value={a.id} />
                <Field label="Rekomendasi akhir">
                  <Select name="final_recommendation" defaultValue={defaultRec} required>
                    <option value="" disabled>Pilih</option>
                    {REC_VALUES.map((r) => <option key={r} value={r}>{REC_LABEL[r]}</option>)}
                  </Select>
                </Field>
                <Field label="Alasan (terlihat orang tua)"><Textarea name="final_recommendation_reason" defaultValue={defaultReason} required /></Field>
                <Button type="submit" className="w-full">Setujui dan Publikasikan</Button>
              </form>
            </Card>
          )}
          {(a.status === "pending" || a.status === "approved") && (
            <Card>
              <h2 className="mb-3 text-base font-bold">{a.status === "approved" ? "Tarik kembali untuk revisi" : "Kembalikan untuk revisi"}</h2>
              <form action={requestRevision} className="space-y-3">
                <input type="hidden" name="id" value={a.id} />
                <Field label="Alasan revisi"><Textarea name="revision_reason" required /></Field>
                <Button type="submit" variant="secondary" className="w-full">Kembalikan untuk Revisi</Button>
              </form>
            </Card>
          )}

          <Card className="text-sm">
            <h2 className="mb-3 text-base font-bold">Riwayat persetujuan</h2>
            {(logs ?? []).length === 0 && <p className="text-muted">Belum ada.</p>}
            <ul className="space-y-3">
              {(logs ?? []).map((l: any, i: number) => (
                <li key={i}>
                  <p className="font-semibold">{ACTION_LABEL[l.action] ?? l.action}</p>
                  <p className="text-xs text-muted">{new Date(l.created_at).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })} · {actorName.get(l.actor_id) ?? "tutor"}</p>
                  {l.reason && <p className="mt-1">{l.reason}</p>}
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </>
  );
}
