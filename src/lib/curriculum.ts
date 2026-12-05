import type { SupabaseClient } from "@supabase/supabase-js";

// Satu indikator per baris. Awali dengan [P] bila itu kemampuan PRASYARAT; selain itu dianggap kemampuan inti.
export function parseIndicators(text: string) {
  return text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 20)
    .map((l) => {
      const pre = /^\[p\]\s*/i.test(l);
      const description = l.replace(/^\[p\]\s*/i, "").slice(0, 300).trim();
      return { description, is_prerequisite: pre, is_core: !pre };
    })
    .filter((i) => i.description.length > 0);
}

export async function createMaterialWithIndicators(
  supabase: SupabaseClient,
  v: { subject_id: string; phase_id: number | null; name: string; indicatorsText: string },
): Promise<{ id?: string; error?: string }> {
  const name = v.name.trim();
  if (name.length < 2) return { error: "Nama materi minimal 2 huruf." };
  const indicators = parseIndicators(v.indicatorsText);
  if (indicators.length === 0) return { error: "Isi minimal satu indikator kemampuan (satu per baris)." };

  const { data: mat, error } = await supabase
    .from("learning_materials")
    .insert({ subject_id: v.subject_id, phase_id: v.phase_id, name })
    .select("id")
    .single();
  if (error || !mat) {
    return { error: error?.code === "23505" ? "Materi dengan nama itu sudah ada pada mapel ini." : "Gagal menyimpan materi." };
  }
  const { error: e2 } = await supabase
    .from("assessment_indicators")
    .insert(indicators.map((i, idx) => ({ ...i, material_id: mat.id, sort_order: idx })));
  if (e2) {
    await supabase.from("learning_materials").update({ is_active: false }).eq("id", mat.id);
    return { error: "Gagal menyimpan indikator. Materi dinonaktifkan; coba lagi." };
  }
  return { id: mat.id };
}
