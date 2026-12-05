import Link from "next/link";
import { notFound } from "next/navigation";
import { Alert, Button, Card, PageHeader } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";
import type { Student } from "@/lib/types";
import { saveAssignments } from "../actions";

export default async function AssignStudents({
  params, searchParams,
}: { params: Promise<{ id: string }>; searchParams: Promise<{ e?: string; ok?: string }> }) {
  const { id } = await params;
  const { e, ok } = await searchParams;
  const supabase = await createClient();
  const { data: tutor } = await supabase.from("tutors").select("id, tutor_code, display_name").eq("id", id).maybeSingle();
  if (!tutor) notFound();
  const [{ data: sd }, { data: ts }] = await Promise.all([
    supabase.from("students").select("id, full_name, education_level, grade, class_label").eq("is_active", true).order("full_name"),
    supabase.from("tutor_students").select("student_id").eq("tutor_id", id).is("ended_at", null),
  ]);
  const students = (sd ?? []) as Student[];
  const assigned = new Set((ts ?? []).map((r: any) => r.student_id));

  return (
    <>
      <PageHeader title={`Siswa untuk tutor ${tutor.tutor_code}`} description={`${tutor.display_name} hanya bisa menilai siswa yang dicentang.`} />
      <div className="mb-4 space-y-3">
        {e && <Alert tone="error">{e}</Alert>}
        {ok && <Alert tone="ok">{ok}</Alert>}
        <Link href="/admin/tutor" className="text-sm font-semibold text-turquoise-dark">← Kembali ke daftar tutor</Link>
      </div>
      <Card>
        {students.length === 0 ? <p className="text-sm text-muted">Belum ada siswa aktif.</p> : (
          <form action={saveAssignments} className="space-y-4">
            <input type="hidden" name="tutor_id" value={tutor.id} />
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {students.map((s) => (
                <label key={s.id} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-line px-3 hover:bg-lavender-soft">
                  <input type="checkbox" name="student_ids" value={s.id} defaultChecked={assigned.has(s.id)} className="h-4 w-4 accent-[#0080B0]" />
                  <span className="text-sm">
                    {s.full_name} <span className="text-xs text-muted">{s.education_level}{s.education_level === "PAUD" ? "" : ` ${s.grade}`}</span>
                  </span>
                </label>
              ))}
            </div>
            <Button type="submit">Simpan penugasan</Button>
          </form>
        )}
      </Card>
    </>
  );
}
