import Link from "next/link";
import { Alert, Badge, Button, Card, ConfirmAction, Field, Input, PageHeader, Select, TableWrap, td, th } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";
import { LEVELS, type Student } from "@/lib/types";
import { createStudent, removeStudent } from "./actions";
import { ImportForm } from "./import-form";

export default async function SiswaPage({ searchParams }: { searchParams: Promise<{ e?: string; ok?: string }> }) {
  const { e, ok } = await searchParams;
  const supabase = await createClient();
  const { data } = await supabase
    .from("students")
    .select("id, full_name, nickname, education_level, grade, class_label, school_name, is_active, archived_at")
    .order("is_active", { ascending: false })
    .order("full_name");
  const students = (data ?? []) as Student[];

  return (
    <>
      <PageHeader title="Siswa" description={`${students.filter((s) => s.is_active).length} siswa aktif.`} />
      <div className="mb-4 space-y-3">
        {e && <Alert tone="error">{e}</Alert>}
        {ok && <Alert tone="ok">{ok}</Alert>}
      </div>

      <Card className="mb-6">
        <h2 className="mb-4 text-base font-bold">Tambah siswa</h2>
        <form action={createStudent} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Nama lengkap"><Input name="full_name" required /></Field>
          <Field label="Nama panggilan"><Input name="nickname" /></Field>
          <Field label="Jenjang">
            <Select name="education_level" defaultValue="SD" required>
              {LEVELS.map((l) => <option key={l}>{l}</option>)}
            </Select>
          </Field>
          <Field label="Kelas" hint="PAUD = 0 · SD 1–6 · SMP 7–9 · SMA 10–12">
            <Input name="grade" type="number" min={0} max={12} defaultValue={1} required />
          </Field>
          <Field label="Label kelas (opsional)" hint="Mis. TK B, Kelas 4A"><Input name="class_label" /></Field>
          <Field label="Sekolah (opsional)"><Input name="school_name" /></Field>
          <div className="rounded-xl bg-lavender-soft p-4 sm:col-span-2 lg:col-span-3">
            <p className="mb-3 text-sm font-semibold">Akun login orang tua (opsional)</p>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Nama orang tua/wali"><Input name="parent_name" /></Field>
              <Field label="Username" hint="Huruf kecil/angka, 4–30 karakter. Kakak-adik boleh memakai username yang sama.">
                <Input name="parent_username" autoCapitalize="none" autoComplete="off" />
              </Field>
              <Field label="Password" hint="Minimal 8 karakter. Kosongkan bila username sudah ada.">
                <Input name="parent_password" type="text" autoComplete="off" />
              </Field>
            </div>
          </div>
          <div className="sm:col-span-2 lg:col-span-3"><Button type="submit">Simpan siswa</Button></div>
        </form>
      </Card>

      <Card className="mb-6">
        <h2 className="mb-1 text-base font-bold">Impor banyak siswa dari Excel / CSV</h2>
        <p className="mb-4 text-sm text-muted">
          Unduh <a className="font-semibold text-turquoise-dark" href="/templates/template-siswa.xlsx" download>template Excel</a>,
          isi data siswa (dan akun orang tua bila perlu), lalu unggah. Periksa dulu sebelum menyimpan.
        </p>
        <ImportForm />
      </Card>

      <TableWrap>
        <table className="w-full min-w-[640px]">
          <thead className="border-b border-line bg-background">
            <tr><th className={th}>Nama</th><th className={th}>Jenjang / kelas</th><th className={th}>Sekolah</th><th className={th}>Status</th><th className={th}></th></tr>
          </thead>
          <tbody className="divide-y divide-line">
            {students.length === 0 && (
              <tr><td className={td} colSpan={5}>Belum ada siswa.</td></tr>
            )}
            {students.map((s) => (
              <tr key={s.id} className={s.is_active ? "" : "opacity-60"}>
                <td className={td}>
                  <Link href={`/admin/siswa/${s.id}`} className="font-semibold text-turquoise-dark">{s.full_name}</Link>
                  {s.nickname && <p className="text-xs text-muted">{s.nickname}</p>}
                </td>
                <td className={td}>
                  {s.education_level} {s.education_level === "PAUD" ? "" : `· ${s.grade}`}
                  {s.class_label && <span className="text-muted"> ({s.class_label})</span>}
                </td>
                <td className={td}>{s.school_name ?? "—"}</td>
                <td className={td}>{s.is_active ? <Badge tone="success">Aktif</Badge> : <Badge>Diarsipkan</Badge>}</td>
                <td className={td}>
                  {s.is_active && (
                    <ConfirmAction
                      action={removeStudent}
                      fields={{ id: s.id }}
                      label="Hapus"
                      message="Siswa tanpa riwayat dihapus permanen. Jika sudah punya riwayat belajar, siswa diarsipkan dan riwayat tetap tersimpan."
                      confirmLabel="Ya, hapus siswa"
                    />
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableWrap>
    </>
  );
}
