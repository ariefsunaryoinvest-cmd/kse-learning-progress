import Link from "next/link";
import { Card, PageHeader } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";

export default async function AdminDashboard() {
  const supabase = await createClient();
  const count = async (table: string, filter?: (q: any) => any) => {
    let q = supabase.from(table).select("id", { count: "exact", head: true });
    if (filter) q = filter(q);
    const { count } = await q;
    return count ?? 0;
  };
  const [students, tutors, pending, sessions] = await Promise.all([
    count("students", (q) => q.eq("is_active", true)),
    count("tutors", (q) => q.eq("is_active", true)),
    count("assessments", (q) => q.eq("status", "pending")),
    count("learning_sessions"),
  ]);
  const stats = [
    { label: "Siswa aktif", value: students },
    { label: "Tutor aktif", value: tutors },
    { label: "Pertemuan tercatat", value: sessions },
    { label: "Menunggu persetujuan", value: pending },
  ];
  return (
    <>
      <PageHeader title="Dashboard" description="Ringkasan KSE Learning Progress." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label}>
            <p className="text-sm text-muted">{s.label}</p>
            <p className="mt-2 text-3xl font-bold text-ink">{s.value}</p>
          </Card>
        ))}
      </div>
      <div className="mt-6 flex flex-wrap gap-4 text-sm">
        <Link href="/admin/penilaian" className="font-semibold text-turquoise-dark">Buka Pusat Verifikasi →</Link>
        <Link href="/admin/siswa" className="font-semibold text-turquoise-dark">Lihat progres siswa →</Link>
      </div>
      <p className="mt-4 text-sm text-muted">Grafik ringkasan dan rekap per tutor dibangun pada tahap berikutnya.</p>
    </>
  );
}
