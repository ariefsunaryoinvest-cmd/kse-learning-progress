import { Alert, Badge, Button, Card, ConfirmAction, Field, Input, PageHeader, Select, Textarea } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";
import { createMaterial, deactivateMaterial, verifyMaterial } from "./actions";

export default async function Kurikulum({ searchParams }: { searchParams: Promise<{ e?: string; ok?: string }> }) {
  const { e, ok } = await searchParams;
  const supabase = await createClient();
  const [subs, phases, mats, inds] = await Promise.all([
    supabase.from("subjects").select("id, name, origin").eq("is_active", true).order("name"),
    supabase.from("education_phases").select("id, label").order("id"),
    supabase.from("learning_materials").select("id, subject_id, phase_id, name, origin, verification_status, is_active").eq("is_active", true).order("name"),
    supabase.from("assessment_indicators").select("id, material_id, description, is_prerequisite").eq("is_active", true).order("sort_order"),
  ]);
  const subjects = (subs.data ?? []) as any[];
  const byMat = new Map<string, any[]>();
  (inds.data ?? []).forEach((i: any) => byMat.set(i.material_id, [...(byMat.get(i.material_id) ?? []), i]));

  return (
    <>
      <PageHeader title="Kurikulum" description="Materi dan indikator yang dipakai tutor saat menilai. Isi lembaga ditandai terpisah dari CP resmi pemerintah." />
      <div className="mb-4 space-y-3">
        {e && <Alert tone="error">{e}</Alert>}
        {ok && <Alert tone="ok">{ok}</Alert>}
        <Alert tone="warning">
          Materi di sini adalah <b>tujuan pembelajaran buatan lembaga</b>, bukan CP resmi Kemendikdasmen. Pemetaan CP resmi menyusul setelah dokumennya diverifikasi.
        </Alert>
      </div>

      <Card className="mb-6">
        <h2 className="mb-4 text-base font-bold">Tambah materi</h2>
        <form action={createMaterial} className="grid gap-4 sm:grid-cols-2">
          <Field label="Mata pelajaran">
            <Select name="subject_id" defaultValue="" required>
              <option value="" disabled>Pilih mapel</option>
              {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}{s.origin === "lembaga" ? " (lembaga)" : ""}</option>)}
            </Select>
          </Field>
          <Field label="Fase (opsional)">
            <Select name="phase_id" defaultValue="">
              <option value="">Semua fase</option>
              {(phases.data ?? []).map((p: any) => <option key={p.id} value={p.id}>{p.label}</option>)}
            </Select>
          </Field>
          <div className="sm:col-span-2"><Field label="Nama materi"><Input name="name" required /></Field></div>
          <div className="sm:col-span-2">
            <Field label="Indikator kemampuan" hint="Satu indikator per baris. Awali dengan [P] bila itu kemampuan prasyarat; selain itu dianggap kemampuan inti.">
              <Textarea name="indicators" required placeholder={"Menghitung perkalian bilangan hingga 10\n[P] Menghitung penjumlahan berulang"} />
            </Field>
          </div>
          <div className="sm:col-span-2"><Button type="submit">Simpan materi</Button></div>
        </form>
      </Card>

      <div className="space-y-6">
        {subjects.map((s) => {
          const list = (mats.data ?? []).filter((m: any) => m.subject_id === s.id);
          return (
            <section key={s.id}>
              <h2 className="mb-2 text-base font-bold">{s.name}</h2>
              {list.length === 0 && <p className="text-sm text-muted">Belum ada materi.</p>}
              <div className="space-y-3">
                {list.map((m: any) => (
                  <Card key={m.id} className="p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-semibold">{m.name}</p>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone="lavender">Lembaga</Badge>
                        {m.verification_status === "terverifikasi" ? <Badge tone="success">Terverifikasi</Badge> : <Badge tone="warning">Belum diverifikasi</Badge>}
                      </div>
                    </div>
                    <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
                      {(byMat.get(m.id) ?? []).map((i: any) => (
                        <li key={i.id}>{i.description}{i.is_prerequisite && <span className="ml-2 text-xs text-muted">(prasyarat)</span>}</li>
                      ))}
                    </ul>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      {m.verification_status !== "terverifikasi" && (
                        <form action={verifyMaterial}><input type="hidden" name="id" value={m.id} /><Button type="submit" variant="secondary">Tandai terverifikasi</Button></form>
                      )}
                      <ConfirmAction action={deactivateMaterial} fields={{ id: m.id }} label="Nonaktifkan"
                        message="Materi tidak akan muncul lagi untuk tutor. Penilaian lama tetap tersimpan." confirmLabel="Ya, nonaktifkan" />
                    </div>
                  </Card>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </>
  );
}
