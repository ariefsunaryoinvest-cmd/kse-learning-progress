import Link from "next/link";
import { Alert, Badge, Card, PageHeader, StatusBadge, fmtDate } from "@/components/ui";
import { requireRole } from "@/lib/auth";
import { todayJakarta } from "@/lib/date";
import { ASSESSMENT_COLUMNS, enrich, type AssessmentRow } from "@/lib/queries";
import { createClient } from "@/lib/supabase/server";
import type { Student } from "@/lib/types";

export default async function TutorHome({ searchParams }: { searchParams: Promise<{ e?: string; ok?: string }> }) {
  const { e, ok } = await searchParams;
  const profile = await requireRole("tutor");
  const supabase = await createClient();
  const { data: tutor } = await supabase.from("tutors").select("id, tutor_code").eq("profile_id", profile.id).single();
  if (!tutor) return <Alert tone="error">Data tutor tidak ditemukan. Hubungi admin.</Alert>;

  const [stu, mine, today] = await Promise.all([
    supabase.from("students").select("id, full_name, education_level, grade, class_label").order("full_name"),
    supabase.from("assessments").select(ASSESSMENT_COLUMNS).eq("tutor_id", tutor.id).order("created_at", { ascending: false }).limit(300),
    supabase.from("learning_sessions").select("id", { count: "exact", head: true }).eq("tutor_id", tutor.id).eq("session_date", todayJakarta()),
  ]);
  const students = (stu.data ?? []) as Student[];
  const rows = (mine.data ?? []) as unknown as AssessmentRow[];
  const todo = await enrich(supabase, rows.filter((r) => r.status === "draft" || r.status === "revision"));
  const pending = rows.filter((r) => r.status === "pending").length;

  const stats = [
    { label: "Siswa saya", value: students.length },
    { label: "Pertemuan hari ini", value: today.count ?? 0 },
    { label: "Belum selesai", value: todo.length },
    { label: "Menunggu persetujuan", value: pending },
  ];

  return (
    <>
      <PageHeader title={`Halo, ${profile.full_name}`} description={`Kode tutor ${tutor.tutor_code}`} />
      <div className="mb-4 space-y-3">
        {e && <Alert tone="error">{e}</Alert>}
        {ok && <Alert tone="ok">{ok}</Alert>}
      </div>

      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label} className="p-4">
            <p className="text-xs text-muted">{s.label}</p>
            <p className="mt-1 text-2xl font-bold">{s.value}</p>
          </Card>
        ))}
      </div>

      {todo.length > 0 && (
        <section className="mb-8">
          <h2 className="mb-3 text-base font-bold">Perlu dilanjutkan</h2>
          <div className="space-y-3">
            {todo.map((r) => (
              <Link key={r.id} href={`/tutor/penilaian/${r.id}`} className="block">
                <Card className="p-4 transition hover:border-turquoise">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold">{r.student_name} · {r.material_name}</p>
                    <StatusBadge status={r.status} />
                  </div>
                  <p className="mt-1 text-xs text-muted">{r.subject_name} · {fmtDate(r.session_date)}</p>
                  {r.status === "revision" && r.revision_reason && (
                    <p className="mt-2 text-sm text-danger">Catatan admin: {r.revision_reason}</p>
                  )}
                </Card>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section>
        <h2 className="mb-3 text-base font-bold">Daftar siswa</h2>
        {students.length === 0 ? (
          <Alert tone="warning">Belum ada siswa yang ditugaskan kepada Anda. Minta admin mengatur penugasan.</Alert>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {students.map((s) => (
              <Card key={s.id} className="flex items-center justify-between gap-3 p-4">
                <div>
                  <p className="font-semibold">{s.full_name}</p>
                  <p className="text-xs text-muted">
                    <Badge tone="lavender">{s.education_level}{s.education_level === "PAUD" ? "" : ` ${s.grade}`}</Badge>
                    {s.class_label && <span className="ml-2">{s.class_label}</span>}
                  </p>
                </div>
                <Link href={`/tutor/penilaian/baru?siswa=${s.id}`}
                  className="inline-flex min-h-11 items-center rounded-xl bg-turquoise px-4 text-sm font-semibold text-white hover:bg-turquoise-dark">
                  Nilai
                </Link>
              </Card>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
