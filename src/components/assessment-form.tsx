import { Button, Field, Textarea } from "@/components/ui";
import { SCORE_DESC, SCORE_LABEL, type IndicatorScore } from "@/lib/scoring";
import { saveAssessment } from "@/app/tutor/penilaian/actions";

export interface FormInitial { assessmentId?: string; followup_solution?: string | null }

// Tutor hanya memilih skor 1–5 per indikator + satu saran singkat. Deskripsi untuk orang tua dibuat otomatis di server.
export function AssessmentForm(props: {
  studentId: string; subjectId: string; materialId: string; sessionDate: string; duration: string;
  indicators: IndicatorScore[]; initial?: FormInitial;
}) {
  const { initial = {} } = props;
  return (
    <form action={saveAssessment} className="space-y-6">
      <input type="hidden" name="student_id" value={props.studentId} />
      <input type="hidden" name="subject_id" value={props.subjectId} />
      <input type="hidden" name="material_id" value={props.materialId} />
      <input type="hidden" name="session_date" value={props.sessionDate} />
      <input type="hidden" name="duration" value={props.duration} />
      {initial.assessmentId && <input type="hidden" name="assessment_id" value={initial.assessmentId} />}

      <details className="rounded-xl bg-lavender-soft p-4 text-xs text-charcoal">
        <summary className="cursor-pointer text-sm font-semibold text-ink">Arti skor 1–5</summary>
        <ul className="mt-3 space-y-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <li key={n}><b className="text-ink">{n} · {SCORE_LABEL[n]}</b> — {SCORE_DESC[n]}</li>
          ))}
        </ul>
      </details>

      <div className="space-y-5">
        {props.indicators.map((ind) => (
          <fieldset key={ind.id} className="space-y-2">
            <legend className="text-sm font-semibold text-ink">
              {ind.description}
              {ind.is_prerequisite && <span className="ml-2 text-xs font-normal text-muted">(prasyarat)</span>}
            </legend>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <label key={n} className="relative cursor-pointer">
                  <input type="radio" name={`score_${ind.id}`} value={n} defaultChecked={ind.score === n} className="peer sr-only" />
                  <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-line bg-white text-base font-bold text-charcoal transition peer-checked:border-turquoise peer-checked:bg-turquoise peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-turquoise peer-focus-visible:ring-offset-2">
                    {n}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        ))}
      </div>

      <Field label="Saran / rekomendasi tutor untuk siswa (singkat)" hint="Opsional. Akan ditampilkan kepada orang tua setelah disetujui admin.">
        <Textarea name="followup_solution" maxLength={300} className="min-h-20" defaultValue={initial.followup_solution ?? ""}
          placeholder="Contoh: Latihan perkalian 6–9 di rumah 10 menit setiap hari." />
      </Field>

      <div className="flex flex-wrap gap-3">
        <Button type="submit" name="intent" value="draft" variant="secondary">Simpan draft & lihat pratinjau</Button>
        <Button type="submit" name="intent" value="submit">Kirim untuk persetujuan</Button>
      </div>
    </form>
  );
}
