import Link from "next/link";
import { notFound } from "next/navigation";
import { Alert, Badge, Button, Card, Field, Input, PageHeader, RecBadge, TableWrap, fmtDate, td, th } from "@/components/ui";
import { ProgressChart } from "@/components/progress-chart";
import { meanByAssessment } from "@/lib/queries";
import { createClient } from "@/lib/supabase/server";
import { saveParentAccount } from "../actions";

export default async function StudentProgress({
  params, searchParams,
}: { params: Promise<{ id: string }>; searchParams: Promise<{ e?: string; ok?: string }> }) {
  const { id } = await params;
  const { e, ok } = await searchParams;
  const supabase = await createClient();
  const { data: s } = await supabase.from("students")
    .select("id, full_name, education_level, grade, class_label, school_name, is_active").eq("id", id).maybeSingle();
  if (!s) notFound();

  const { data: links } = await supabase.from("student_parents").select("parent_id").eq("student_id", id);
  const pids = (links ?? []).map((l: any) => l.parent_id);
  const { data: parents } = pids.length
    ? await supabase.from("parents").select("id, username, profile_id").in("id", pids)
    : { data: [] as any[] };
  const { data: pprofiles } = (parents ?? []).length
    ? await supabase.from("profiles").select("id, full_name").in("id", (parents ?? []).map((p: any) => p.profile_id))
    : { data: [] as any[] };
  const pname = new Map((pprofiles ?? []).map((p: any) => [p.id, p.full_name]));

  const { data: scores } = await supabase.from("v_assessment_scores")
    .select("assessment_id, material_id, tutor_id, session_date, score, final_recommendation").eq("student_id", id);
  const rows = (scores ?? []) as { assessment_id: string; material_id: string; tutor_id: string; session_date: string; score: number; final_recommendation: string | null }[];

  const materialIds = Array.from(new Set(rows.map((r) => r.material_id)));
  const tutorIds = Array.from(new Set(rows.map((r) => r.tutor_id)));
  const [mats, tuts, subs, pend] = await Promise.all([
    materialIds.length ? supabase.from("learning_materials").select("id, name, subject_id").in("id", materialIds) : { data: [] as any[] },
    tutorIds.length ? supabase.from("tutors").select("id, tutor_code").in("id", tutorIds) : { data: [] as any[] },
    supabase.from("subjects").select("id, name"),
    supabase.from("assessments").select("id", { count: "exact", head: true }).eq("student_id", id).neq("status", "approved"),
  ]);
  const M = new Map((mats.data ?? []).map((m: any) => [m.id, m]));
  const T = new Map((tuts.data ?? []).map((t: any) => [t.id, t.tutor_code]));
  const U = new Map((subs.data ?? []).map((x: any) => [x.id, x.name]));

  const groups = materialIds.map((mid) => {
    const mrows = rows.filter((r) => r.material_id === mid);
    const series = meanByAssessment(mrows);
    const meta = new Map(mrows.map((r) => [r.assessment_id, r]));
    const m: any = M.get(mid);
    return { mid, name: m?.name ?? "—", subject: (m && U.get(m.subject_id)) ?? "—", series, meta };
  }).sort((a, b) => a.subject.localeCompare(b.subject) || a.name.localeCompare(b.name));

  return (
    <>
      <PageHeader title={s.full_name}
        description={`${s.education_level}${s.education_level === "PAUD" ? "" : ` · kelas ${s.grade}`}${s.class_label ? ` (${s.class_label})` : ""}${s.school_name ? ` · ${s.school_name}` : ""}`}>
        {!s.is_active && <Badge>Diarsipkan</Badge>}
      </PageHeader>
      <div className="mb-4 space-y-3">
        {e && <Alert tone="error">{e}</Alert>}
        {ok && <Alert tone="ok">{ok}</Alert>}
      </div>
      <Card className="mb-6">
        <h2 className="mb-3 text-base font-bold">Akun orang tua</h2>
        {(parents ?? []).length === 0 ? <p className="mb-3 text-sm text-muted">Belum ada akun orang tua yang terhubung.</p> : (
          <ul className="mb-4 space-y-1 text-sm">
            {(parents ?? []).map((p: any) => (
              <li key={p.id}><Badge tone="lavender">{p.username ?? "—"}</Badge> <span className="ml-2">{pname.get(p.profile_id)}</span></li>
            ))}
          </ul>
        )}
        <form action={saveParentAccount} className="grid gap-4 sm:grid-cols-3">
          <input type="hidden" name="student_id" value={s.id} />
          <Field label="Username"><Input name="username" autoCapitalize="none" autoComplete="off" required /></Field>
          <Field label="Nama orang tua/wali"><Input name="name" /></Field>
          <Field label="Password" hint="Wajib untuk akun baru. Bila akun sudah ada, isi untuk mengganti password.">
            <Input name="password" type="text" autoComplete="off" />
          </Field>
          <div className="sm:col-span-3"><Button type="submit" variant="secondary">Simpan / hubungkan akun</Button></div>
        </form>
      </Card>
      <p className="mb-6 text-sm text-muted">
        Grafik hanya memuat penilaian yang sudah disetujui. Nilai di grafik adalah rata-rata skor indikator pada pertemuan itu (hanya untuk melihat tren).
        {(pend.count ?? 0) > 0 && <> Ada {pend.count} penilaian lain yang belum disetujui — lihat di <Link className="font-semibold text-turquoise-dark" href="/admin/penilaian">Pusat Verifikasi</Link>.</>}
      </p>

      {groups.length === 0 && <Card><p className="text-sm text-muted">Belum ada penilaian yang disetujui untuk siswa ini.</p></Card>}
      <div className="space-y-6">
        {groups.map((g) => (
          <Card key={g.mid}>
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-base font-bold">{g.name}</h2>
              <span className="text-sm text-muted">{g.subject} · {g.series.length} pertemuan</span>
            </div>
            <div className="grid gap-4 lg:grid-cols-2">
              <ProgressChart points={g.series.map((p) => ({ label: new Date(p.date + "T00:00:00").toLocaleDateString("id-ID", { day: "numeric", month: "numeric" }), value: p.mean }))} />
              <TableWrap>
                <table className="w-full">
                  <thead className="border-b border-line bg-background"><tr><th className={th}>Tanggal</th><th className={th}>Tutor</th><th className={th}>Rata-rata</th><th className={th}>Rekomendasi</th><th className={th}></th></tr></thead>
                  <tbody className="divide-y divide-line">
                    {g.series.map((p) => {
                      const mt: any = g.meta.get(p.id);
                      return (
                        <tr key={p.id}>
                          <td className={td}>{fmtDate(p.date)}</td>
                          <td className={td}>{T.get(mt?.tutor_id) ?? "—"}</td>
                          <td className={td}>{p.mean}</td>
                          <td className={td}><RecBadge rec={mt?.final_recommendation} /></td>
                          <td className={td}><Link className="font-semibold text-turquoise-dark" href={`/admin/penilaian/${p.id}`}>Detail</Link></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </TableWrap>
            </div>
          </Card>
        ))}
      </div>
    </>
  );
}
