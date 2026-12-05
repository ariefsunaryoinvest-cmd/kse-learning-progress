// Aturan skor 1–5, deskripsi otomatis, dan rekomendasi. Fungsi murni (tanpa database) agar mudah diuji.
export type Recommendation = "mengulang" | "penguatan" | "lanjut";
export const REC_VALUES: Recommendation[] = ["mengulang", "penguatan", "lanjut"];
export const REC_LABEL: Record<Recommendation, string> = {
  mengulang: "Perlu diulang",
  penguatan: "Perlu penguatan",
  lanjut: "Lanjut materi berikutnya",
};

export const SCORE_LABEL: Record<number, string> = {
  1: "Belum Menguasai", 2: "Mulai Berkembang", 3: "Cukup Menguasai", 4: "Menguasai", 5: "Sangat Menguasai",
};
export const SCORE_DESC: Record<number, string> = {
  1: "Masih membutuhkan bimbingan intensif untuk memahami konsep dasar materi.",
  2: "Mulai memahami materi, tetapi masih membutuhkan banyak arahan dan latihan.",
  3: "Sudah memahami konsep dasar, tetapi masih memerlukan penguatan agar lebih mandiri dan konsisten.",
  4: "Mampu mengerjakan materi dengan baik dan relatif mandiri.",
  5: "Menguasai materi dengan sangat baik dan mampu menerapkannya secara mandiri.",
};

export interface IndicatorScore {
  id: string; description: string; is_core: boolean; is_prerequisite: boolean; score: number | null;
}

// Ambang (mudah diubah): "belum menguasai" = skor ≤ 2; "lanjut" butuh inti ≥ 4 dan prasyarat ≥ 3.
export const WEAK_MAX = 2;
export const CORE_PASS_MIN = 4;
export const PREREQ_PASS_MIN = 3;

const joinList = (xs: string[]) =>
  xs.length <= 1 ? (xs[0] ?? "") : `${xs.slice(0, -1).join(", ")} dan ${xs[xs.length - 1]}`;
const quote = (xs: IndicatorScore[]) => joinList(xs.map((i) => `“${i.description}”`));

// Rekomendasi TIDAK memakai rata-rata skor; yang dilihat adalah kompetensi inti dan prasyarat satu per satu.
export function recommend(items: IndicatorScore[]): { category: Recommendation | null; reason: string } {
  const prereq = items.filter((i) => i.is_prerequisite);
  let core = items.filter((i) => i.is_core && !i.is_prerequisite);
  if (core.length === 0) core = items.filter((i) => !i.is_prerequisite);
  if (core.length === 0) core = items;

  if ([...core, ...prereq].some((i) => i.score == null)) {
    return { category: null, reason: "Belum semua kemampuan inti dan prasyarat dinilai." };
  }
  const weakPre = prereq.filter((i) => (i.score as number) <= WEAK_MAX);
  const weakCore = core.filter((i) => (i.score as number) <= WEAK_MAX);
  if (weakPre.length || weakCore.length) {
    const parts: string[] = [];
    if (weakPre.length) parts.push(`kemampuan dasar yang menjadi prasyarat masih perlu dibangun: ${quote(weakPre)}`);
    if (weakCore.length) parts.push(`kemampuan inti masih perlu dibangun: ${quote(weakCore)}`);
    return { category: "mengulang", reason: `Materi sebaiknya diulang dengan pendampingan, karena ${parts.join("; ")}.` };
  }
  const allCoreGood = core.every((i) => (i.score as number) >= CORE_PASS_MIN);
  const allPreOk = prereq.every((i) => (i.score as number) >= PREREQ_PASS_MIN);
  if (allCoreGood && allPreOk) {
    return { category: "lanjut", reason: "Seluruh kemampuan inti sudah dikuasai dengan baik dan kemampuan prasyarat sudah tercapai, sehingga siap lanjut ke materi berikutnya." };
  }
  const notYet = core.filter((i) => (i.score as number) < CORE_PASS_MIN);
  return {
    category: "penguatan",
    reason: `Konsep dasar sudah dipahami, tetapi belum konsisten dan mandiri pada: ${quote(notYet.length ? notYet : core)}. Perlu latihan tambahan sebelum lanjut.`,
  };
}

export function describeAssessment(p: {
  studentName: string; materialName: string; items: IndicatorScore[];
  masteredNotes?: string | null; difficulties?: string | null; followup?: string | null; tutorNotes?: string | null;
  previousMean?: number | null;
}): string {
  const scored = p.items.filter((i) => i.score != null);
  const strong = scored.filter((i) => (i.score as number) >= 4);
  const mid = scored.filter((i) => i.score === 3);
  const low = scored.filter((i) => (i.score as number) <= 2);
  const n = p.studentName;
  const end = (t: string) => (/[.!?]$/.test(t) ? t : `${t}.`);
  const out: string[] = [`${n} telah mempelajari materi “${p.materialName}” pada pertemuan ini.`];

  if (strong.length) out.push(`${n} sudah menunjukkan kemampuan yang baik pada ${quote(strong)}.`);
  if (mid.length) out.push(`Pada ${quote(mid)}, ${n} sudah memahami konsep dasar dan masih memerlukan penguatan agar lebih mandiri dan konsisten.`);
  if (low.length) out.push(`Pada ${quote(low)}, ${n} masih membutuhkan pendampingan dan latihan yang lebih banyak, dan ini hal yang wajar dalam proses belajar.`);

  const note = (label: string, v?: string | null) => (v && v.trim() ? out.push(`${label}: ${end(v.trim())}`) : null);
  note("Hal yang sudah dikuasai", p.masteredNotes);
  note("Catatan tutor", p.tutorNotes);
  note("Kesulitan yang ditemukan", p.difficulties);
  note("Saran dari tutor", p.followup);

  if (p.previousMean != null && scored.length) {
    const mean = scored.reduce((s, i) => s + (i.score as number), 0) / scored.length;
    const d = mean - p.previousMean;
    out.push(
      d >= 0.5 ? `Dibandingkan pertemuan sebelumnya pada materi yang sama, kemampuan ${n} meningkat.`
      : d <= -0.5 ? `Dibandingkan pertemuan sebelumnya pada materi yang sama, hasilnya sedikit menurun sehingga perlu pendampingan tambahan.`
      : `Dibandingkan pertemuan sebelumnya pada materi yang sama, kemampuan ${n} relatif stabil.`,
    );
  }
  return out.join("\n\n");
}

export const meanScore = (scores: number[]) =>
  scores.length ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10 : null;
