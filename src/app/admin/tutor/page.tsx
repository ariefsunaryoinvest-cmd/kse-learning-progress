import Link from "next/link";
import { Alert, Badge, Button, Card, ConfirmAction, Field, Input, PageHeader, TableWrap, td, th } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";
import type { Tutor } from "@/lib/types";
import { createTutor, removeTutor, resetTutorPassword } from "./actions";

export default async function TutorPage({ searchParams }: { searchParams: Promise<{ e?: string; ok?: string }> }) {
  const { e, ok } = await searchParams;
  const supabase = await createClient();
  const { data } = await supabase
    .from("tutors")
    .select("id, profile_id, tutor_code, display_name, is_active, archived_at")
    .order("is_active", { ascending: false })
    .order("tutor_code");
  const tutors = (data ?? []) as Tutor[];

  return (
    <>
      <PageHeader title="Tutor" description="Kode tutor dipakai untuk masuk ke aplikasi. Password diatur oleh admin." />
      <div className="mb-4 space-y-3">
        {e && <Alert tone="error">{e}</Alert>}
        {ok && <Alert tone="ok">{ok}</Alert>}
      </div>

      <Card className="mb-6">
        <h2 className="mb-4 text-base font-bold">Tambah tutor</h2>
        <form action={createTutor} className="grid gap-4 sm:grid-cols-3">
          <Field label="Kode tutor" hint="2–10 huruf/angka, mis. UL"><Input name="code" required maxLength={10} autoCapitalize="characters" /></Field>
          <Field label="Nama tutor"><Input name="name" required /></Field>
          <Field label="Password awal" hint="Minimal 8 karakter">
            <Input name="password" type="password" minLength={8} autoComplete="new-password" required />
          </Field>
          <div className="sm:col-span-3"><Button type="submit">Buat akun tutor</Button></div>
        </form>
      </Card>

      <TableWrap>
        <table className="w-full min-w-[720px]">
          <thead className="border-b border-line bg-background">
            <tr><th className={th}>Kode</th><th className={th}>Nama</th><th className={th}>Status</th><th className={th}>Password</th><th className={th}></th></tr>
          </thead>
          <tbody className="divide-y divide-line">
            {tutors.length === 0 && <tr><td className={td} colSpan={5}>Belum ada tutor.</td></tr>}
            {tutors.map((t) => (
              <tr key={t.id} className={t.is_active ? "" : "opacity-60"}>
                <td className={td}><Badge tone="lavender">{t.tutor_code}</Badge></td>
                <td className={td}>
                  {t.display_name}
                  {t.is_active && <Link href={`/admin/tutor/${t.id}`} className="ml-3 text-sm font-semibold text-turquoise-dark">Atur siswa</Link>}
                </td>
                <td className={td}>{t.is_active ? <Badge tone="success">Aktif</Badge> : <Badge>Diarsipkan</Badge>}</td>
                <td className={td}>
                  {t.is_active && (
                    <details>
                      <summary className="inline-flex min-h-11 cursor-pointer list-none items-center text-sm font-semibold text-turquoise-dark">
                        Ganti password
                      </summary>
                      <form action={resetTutorPassword} className="mt-2 flex gap-2">
                        <input type="hidden" name="tutor_id" value={t.id} />
                        <Input name="password" type="password" minLength={8} placeholder="Password baru" autoComplete="new-password" required />
                        <Button type="submit" variant="secondary">Simpan</Button>
                      </form>
                    </details>
                  )}
                </td>
                <td className={td}>
                  {t.is_active && (
                    <ConfirmAction
                      action={removeTutor}
                      fields={{ tutor_id: t.id }}
                      label="Hapus"
                      message="Tutor tanpa riwayat dihapus permanen. Jika sudah mencatat pertemuan, tutor diarsipkan (tidak bisa masuk) dan riwayat tetap tersimpan."
                      confirmLabel="Ya, hapus tutor"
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
