import Link from "next/link";
import { redirect } from "next/navigation";
import { Alert, Badge, Card, PageHeader } from "@/components/ui";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export default async function ParentHome() {
  await requireRole("parent");
  const supabase = await createClient();
  const { data } = await supabase.from("students")
    .select("id, full_name, education_level, grade, class_label").order("full_name");
  const children = data ?? [];
  if (children.length === 1) redirect(`/orangtua/anak/${children[0].id}`);

  const counts = await Promise.all(children.map((c: any) =>
    supabase.from("assessments").select("id", { count: "exact", head: true }).eq("student_id", c.id)));

  return (
    <>
      <PageHeader title="Perkembangan anak" description="Penilaian tampil di sini setelah disetujui oleh KSE." />
      {children.length === 0 && <Alert tone="warning">Belum ada anak yang terhubung dengan akun ini. Hubungi admin KSE.</Alert>}
      <div className="space-y-3">
        {children.map((c: any, i: number) => (
          <Link key={c.id} href={`/orangtua/anak/${c.id}`} className="block">
            <Card className="flex items-center justify-between gap-3 transition hover:border-turquoise">
              <div>
                <p className="font-semibold">{c.full_name}</p>
                <p className="mt-1 text-xs text-muted">
                  <Badge tone="lavender">{c.education_level}{c.education_level === "PAUD" ? "" : ` ${c.grade}`}</Badge>
                  <span className="ml-2">{counts[i].count ?? 0} penilaian</span>
                </p>
              </div>
              <span className="text-sm font-semibold text-turquoise-dark">Lihat →</span>
            </Card>
          </Link>
        ))}
      </div>
    </>
  );
}
