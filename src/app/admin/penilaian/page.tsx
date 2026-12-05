import Link from "next/link";
import { Alert, Badge, PageHeader, RecBadge, StatusBadge, TableWrap, fmtDate, td, th } from "@/components/ui";
import { cn } from "@/lib/cn";
import { ASSESSMENT_COLUMNS, enrich, type AssessmentRow } from "@/lib/queries";
import { createClient } from "@/lib/supabase/server";

const TABS = [
  { key: "pending", label: "Menunggu persetujuan" },
  { key: "revision", label: "Dikembalikan" },
  { key: "approved", label: "Disetujui" },
  { key: "draft", label: "Draft tutor" },
] as const;

export default async function VerificationCenter({ searchParams }: { searchParams: Promise<{ status?: string; e?: string }> }) {
  const sp = await searchParams;
  const status = TABS.some((t) => t.key === sp.status) ? (sp.status as string) : "pending";
  const supabase = await createClient();

  const counts = await Promise.all(
    TABS.map((t) => supabase.from("assessments").select("id", { count: "exact", head: true }).eq("status", t.key)),
  );
  const { data } = await supabase.from("assessments").select(ASSESSMENT_COLUMNS)
    .eq("status", status).order("created_at", { ascending: false }).limit(200);
  const rows = (await enrich(supabase, (data ?? []) as unknown as AssessmentRow[]))
    .sort((a, b) => b.session_date.localeCompare(a.session_date));

  return (
    <>
      <PageHeader title="Pusat Verifikasi Penilaian" description="Periksa penilaian tutor, lalu setujui atau kembalikan untuk revisi. Orang tua hanya melihat yang sudah disetujui." />
      {sp.e && <div className="mb-4"><Alert tone="error">{sp.e}</Alert></div>}
      <div className="mb-4 flex flex-wrap gap-2">
        {TABS.map((t, i) => (
          <Link key={t.key} href={`/admin/penilaian?status=${t.key}`}
            className={cn("inline-flex min-h-11 items-center gap-2 rounded-xl border px-4 text-sm font-semibold",
              status === t.key ? "border-turquoise bg-turquoise text-white" : "border-line bg-white text-ink hover:bg-lavender-soft")}>
            {t.label}
            <span className={cn("rounded-full px-2 py-0.5 text-xs", status === t.key ? "bg-white/20" : "bg-background")}>{counts[i].count ?? 0}</span>
          </Link>
        ))}
      </div>

      <TableWrap>
        <table className="w-full min-w-[820px]">
          <thead className="border-b border-line bg-background">
            <tr>
              <th className={th}>Pertemuan</th><th className={th}>Siswa</th><th className={th}>Tutor</th>
              <th className={th}>Mapel · Materi</th><th className={th}>Rekomendasi</th><th className={th}>Status</th><th className={th}></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.length === 0 && <tr><td className={td} colSpan={7}>Tidak ada penilaian pada tab ini.</td></tr>}
            {rows.map((r) => (
              <tr key={r.id}>
                <td className={td}>{fmtDate(r.session_date)}</td>
                <td className={td}>{r.student_name}</td>
                <td className={td}><Badge tone="lavender">{r.tutor_code}</Badge></td>
                <td className={td}>{r.subject_name} · {r.material_name}</td>
                <td className={td}><RecBadge rec={r.final_recommendation ?? r.tutor_recommendation ?? r.system_recommendation} /></td>
                <td className={td}><StatusBadge status={r.status} /></td>
                <td className={td}><Link className="font-semibold text-turquoise-dark" href={`/admin/penilaian/${r.id}`}>Lihat detail</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableWrap>
    </>
  );
}
