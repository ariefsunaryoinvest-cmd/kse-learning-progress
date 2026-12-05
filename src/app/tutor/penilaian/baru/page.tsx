import Link from "next/link";
import { redirect } from "next/navigation";
import { AssessmentForm } from "@/components/assessment-form";
import { Alert, Badge, Button, Card, Field, Input, PageHeader, Select, Textarea } from "@/components/ui";
import { requireRole } from "@/lib/auth";
import { isValidDate, todayJakarta, UUID_RE } from "@/lib/date";
import type { IndicatorScore } from "@/lib/scoring";
import { createClient } from "@/lib/supabase/server";
import type { Student } from "@/lib/types";
import { createMaterialTutor } from "../actions";

type SP = { siswa?: string; tgl?: string; durasi?: string; mapel?: string; materi?: string; semua?: string; e?: string; ok?: string };

export default async function NewAssessment({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const profile = await requireRole("tutor");
  const supabase = await createClient();
  const today = todayJakarta();

  const { data: sd } = await supabase.from("students")
    .select("id, full_name, nickname, education_level, grade, class_label, phase_id").order("full_name");
  const students = (sd ?? []) as (Student & { phase_id: number | null })[];
  const student = students.find((s) => s.id === sp.siswa);

  const messages = (
    <div className="mb-4 space-y-3">
      {sp.e && <Alert tone="error">{sp.e}</Alert>}
      {sp.ok && <Alert tone="ok">{sp.ok}</Alert>}
    </div>
  );

  // ---------- Langkah 1: pilih siswa ----------
  if (!student) {
    return (
      <>
        <PageHeader title="Penilaian pertemuan" description="Langkah 1 dari 3 — pilih siswa." />
        {messages}
        {students.length === 0 ? (
          <Alert tone="warning">Belum ada siswa yang ditugaskan kepada Anda. Minta admin mengatur penugasan.</Alert>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {students.map((s) => (
              <Link key={s.id} href={`/tutor/penilaian/baru?siswa=${s.id}`}>
                <Card className="p-4 transition hover:border-turquoise">
                  <p className="font-semibold">{s.full_name}</p>
                  <p className="mt-1 text-xs text-muted">
                    <Badge tone="lavender">{s.education_level}{s.education_level === "PAUD" ? "" : ` ${s.grade}`}</Badge>
                    {s.class_label && <span className="ml-2">{s.class_label}</span>}
                  </p>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </>
    );
  }

  // ---------- Langkah 2: tanggal, durasi, mapel, materi ----------
  const tgl = sp.tgl && isValidDate(sp.tgl) && sp.tgl <= today ? sp.tgl : today;
  const durasi = sp.durasi && /^\d{1,3}$/.test(sp.durasi) ? sp.durasi : "";
  // Hanya materi yang sesuai fase siswa (atau berlaku untuk semua fase); tombol "semua fase" untuk kasus khusus.
  const showAll = sp.semua === "1";
  const [{ data: subjectsAll }, { data: matMeta }] = await Promise.all([
    supabase.from("subjects").select("id, name").eq("is_active", true).order("name"),
    supabase.from("learning_materials").select("id, subject_id, phase_id").eq("is_active", true),
  ]);
  const fits = (m: { phase_id: number | null }) => showAll || m.phase_id == null || m.phase_id === student.phase_id;
  const subjectIds = new Set((matMeta ?? []).filter(fits).map((m: any) => m.subject_id));
  const subjects = (subjectsAll ?? []).filter((s: any) => subjectIds.has(s.id));
  const mapel = sp.mapel && UUID_RE.test(sp.mapel) ? sp.mapel : "";
  const base = new URLSearchParams({ siswa: student.id, tgl, durasi, mapel, ...(showAll ? { semua: "1" } : {}) });

  let materials: { id: string; name: string; verification_status: string }[] = [];
  if (mapel) {
    const { data } = await supabase.from("learning_materials").select("id, name, verification_status, phase_id")
      .eq("subject_id", mapel).eq("is_active", true).order("name");
    materials = (data ?? []).filter(fits);
  }
  const material = materials.find((m) => m.id === sp.materi);

  // ---------- Langkah 3: skor ----------
  let step3: React.ReactNode = null;
  if (material) {
    const { data: tutor } = await supabase.from("tutors").select("id").eq("profile_id", profile.id).single();
    const { data: ses } = await supabase.from("learning_sessions").select("id")
      .eq("student_id", student.id).eq("tutor_id", tutor?.id ?? "").eq("session_date", tgl).limit(1).maybeSingle();
    if (ses) {
      const { data: existing } = await supabase.from("assessments").select("id").eq("session_id", ses.id).eq("material_id", material.id).maybeSingle();
      if (existing) redirect(`/tutor/penilaian/${existing.id}?ok=${encodeURIComponent("Materi ini sudah dinilai pada pertemuan tersebut. Anda dapat melanjutkannya di sini.")}`);
    }
    const { data: ind } = await supabase.from("assessment_indicators")
      .select("id, description, is_core, is_prerequisite").eq("material_id", material.id).eq("is_active", true).order("sort_order");
    const indicators: IndicatorScore[] = (ind ?? []).map((i: any) => ({ ...i, score: null }));
    step3 = (
      <Card className="mt-6">
        <h2 className="mb-1 text-base font-bold">Langkah 3 — Skor: {material.name}</h2>
        <p className="mb-5 text-xs text-muted">Beri skor 1–5 untuk setiap indikator, lalu isi catatan.</p>
        {indicators.length === 0
          ? <Alert tone="warning">Materi ini belum punya indikator. Minta admin menambahkannya di menu Kurikulum.</Alert>
          : <AssessmentForm studentId={student.id} subjectId={mapel} materialId={material.id} sessionDate={tgl}
              duration={durasi} indicators={indicators} />}
      </Card>
    );
  }

  return (
    <>
      <PageHeader title="Penilaian pertemuan" description={`Siswa: ${student.full_name}`}>
        <Link href="/tutor/penilaian/baru" className="text-sm font-semibold text-turquoise-dark">Ganti siswa</Link>
      </PageHeader>
      {messages}

      <Card>
        <h2 className="mb-4 text-base font-bold">Langkah 2 — Pertemuan, mapel, dan materi</h2>
        <form method="get" className="grid gap-4 sm:grid-cols-3">
          <input type="hidden" name="siswa" value={student.id} />
          {showAll && <input type="hidden" name="semua" value="1" />}
          <Field label="Tanggal pertemuan" hint="Tanggal pertemuan yang sebenarnya.">
            <Input name="tgl" type="date" defaultValue={tgl} max={today} required />
          </Field>
          <Field label="Durasi (menit)"><Input name="durasi" type="number" min={1} max={480} defaultValue={durasi} /></Field>
          <Field label="Mata pelajaran">
            <Select name="mapel" defaultValue={mapel} required>
              <option value="" disabled>Pilih mapel</option>
              {subjects.map((s: any) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </Select>
          </Field>
          <div className="flex flex-wrap items-center gap-4 sm:col-span-3">
            <Button type="submit" variant="secondary">Tampilkan materi</Button>
            <Link className="text-sm font-semibold text-turquoise-dark"
              href={`/tutor/penilaian/baru?${new URLSearchParams({ siswa: student.id, tgl, durasi, mapel, ...(showAll ? {} : { semua: "1" }) })}`}>
              {showAll ? "Hanya fase siswa ini" : "Tampilkan materi semua fase"}
            </Link>
          </div>
        </form>
      </Card>

      {mapel && (
        <Card className="mt-6">
          <h2 className="mb-3 text-base font-bold">Pilih materi</h2>
          {materials.length === 0 ? (
            <p className="text-sm text-muted">Belum ada materi untuk mapel dan fase ini. Coba “Tampilkan materi semua fase”, atau buat materi baru di bawah.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {materials.map((m) => (
                <Link key={m.id} href={`/tutor/penilaian/baru?${new URLSearchParams({ ...Object.fromEntries(base), materi: m.id })}`}
                  className={`inline-flex min-h-11 items-center gap-2 rounded-xl border px-4 text-sm font-semibold ${m.id === sp.materi ? "border-turquoise bg-turquoise text-white" : "border-line bg-white text-ink hover:bg-lavender-soft"}`}>
                  {m.name}
                  {m.verification_status !== "terverifikasi" && <span className="text-xs font-normal opacity-70">(belum diverifikasi)</span>}
                </Link>
              ))}
            </div>
          )}
          <details className="mt-5">
            <summary className="cursor-pointer text-sm font-semibold text-turquoise-dark">+ Materi belum ada? Buat materi baru</summary>
            <form action={createMaterialTutor} className="mt-3 space-y-3">
              <input type="hidden" name="student_id" value={student.id} />
              <input type="hidden" name="subject_id" value={mapel} />
              <input type="hidden" name="tgl" value={tgl} />
              <input type="hidden" name="durasi" value={durasi} />
              <Field label="Nama materi"><Input name="name" required /></Field>
              <Field label="Indikator kemampuan" hint="Satu indikator per baris. Awali dengan [P] bila itu kemampuan prasyarat.">
                <Textarea name="indicators" required placeholder={"Menghitung penjumlahan bilangan hingga 100\n[P] Mengenal nilai tempat puluhan dan satuan"} />
              </Field>
              <Button type="submit" variant="secondary">Simpan materi baru</Button>
            </form>
          </details>
        </Card>
      )}
      {step3}
    </>
  );
}
