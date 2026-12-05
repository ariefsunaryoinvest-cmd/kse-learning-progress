import Link from "next/link";
import { PageHeader, RecBadge, StatusBadge, TableWrap, fmtDate, td, th } from "@/components/ui";
import { requireRole } from "@/lib/auth";
import { ASSESSMENT_COLUMNS, enrich, type AssessmentRow } from "@/lib/queries";
import { createClient } from "@/lib/supabase/server";

export default async function Riwayat() {
  const profile = await requireRole("tutor");
  const supabase = await createClient();
  const { data: tutor } = await supabase.from("tutors").select("id").eq("profile_id", profile.id).single();
  const { data } = await supabase.from("assessments").select(ASSESSMENT_COLUMNS)
    .eq("tutor_id", tutor?.id ?? "").order("created_at", { ascending: false }).limit(300);
  const rows = (await enrich(supabase, (data ?? []) as unknown as AssessmentRow[]))
    .sort((a, b) => b.session_date.localeCompare(a.session_date));

  return (
    <>
      <PageHeader title="Riwayat penilaian" description="Semua penilaian yang pernah Anda isi. Penilaian lama tidak pernah tertimpa." />
      <TableWrap>
        <table className="w-full min-w-[640px]">
          <thead className="border-b border-line bg-background">
            <tr><th className={th}>Tanggal</th><th className={th}>Siswa</th><th className={th}>Materi</th><th className={th}>Status</th><th className={th}>Rekomendasi</th><th className={th}></th></tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.length === 0 && <tr><td className={td} colSpan={6}>Belum ada penilaian.</td></tr>}
            {rows.map((r) => (
              <tr key={r.id}>
                <td className={td}>{fmtDate(r.session_date)}</td>
                <td className={td}>{r.student_name}</td>
                <td className={td}>{r.subject_name} · {r.material_name}</td>
                <td className={td}><StatusBadge status={r.status} /></td>
                <td className={td}><RecBadge rec={r.final_recommendation ?? r.system_recommendation} /></td>
                <td className={td}><Link className="font-semibold text-turquoise-dark" href={`/tutor/penilaian/${r.id}`}>Buka</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableWrap>
    </>
  );
}
