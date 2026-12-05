import { NextResponse } from "next/server";
import ExcelJS from "exceljs";
import { getCurrentProfile } from "@/lib/auth";
import { logAdminAction } from "@/lib/audit";
import { ensureParentAccount, linkStudentParent, USERNAME_RE } from "@/lib/parent-accounts";
import { createAdminClient } from "@/lib/supabase/admin";
import { gradeMatchesLevel, LEVELS, type EducationLevel } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;
const MAX_ROWS = 400;

// ---------- pembaca berkas ----------
function parseCsv(text: string): string[][] {
  text = text.replace(/^\uFEFF/, "");
  const first = text.split(/\r?\n/, 1)[0] ?? "";
  const delim = (first.match(/;/g)?.length ?? 0) > (first.match(/,/g)?.length ?? 0) ? ";" : ",";
  const rows: string[][] = [];
  let row: string[] = [], cell = "", inQ = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQ) {
      if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else inQ = false; } else cell += c;
    } else if (c === '"') inQ = true;
    else if (c === delim) { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); cell = ""; rows.push(row); row = [];
    } else cell += c;
  }
  if (cell.length || row.length) { row.push(cell); rows.push(row); }
  return rows;
}
function cellText(v: any): string {
  if (v == null) return "";
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  if (typeof v === "object") {
    if ("richText" in v) return v.richText.map((r: any) => r.text).join("").trim();
    if ("text" in v) return String(v.text).trim();
    if ("result" in v) return String(v.result ?? "").trim();
  }
  return String(v).trim();
}
async function readXlsx(buf: ArrayBuffer): Promise<string[][]> {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(Buffer.from(buf) as any);
  const ws = wb.worksheets[0];
  if (!ws) return [];
  const n = ws.columnCount;
  const rows: string[][] = [];
  ws.eachRow({ includeEmpty: false }, (row) => {
    const vals = row.values as any[];
    rows.push(Array.from({ length: n }, (_, i) => cellText(vals[i + 1])));
  });
  return rows;
}

// ---------- validasi ----------
interface Parsed {
  name: string; nickname: string; level: EducationLevel; grade: number; classLabel: string; school: string;
  tutorCodes: string[]; parentName: string; username: string; password: string;
}
interface Item { line: number; name: string; status: "ok" | "skip" | "error"; messages: string[]; d?: Parsed }

const norm = (h: string) => h.toLowerCase().trim().replace(/[\s-]+/g, "_");
const ALIAS: Record<string, string> = {
  nama: "nama_lengkap", username: "username_orang_tua", password: "password_orang_tua", kode_tutor: "kode_tutor",
};

async function pool<T, R>(items: T[], size: number, fn: (t: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(size, items.length) }, async () => {
    while (next < items.length) { const i = next++; out[i] = await fn(items[i]); }
  }));
  return out;
}

export async function POST(req: Request) {
  const me = await getCurrentProfile();
  if (!me || !me.is_active || me.role !== "manager") return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 });

  const form = await req.formData();
  const file = form.get("file");
  const mode = form.get("mode") === "save" ? "save" : "check";
  if (!(file instanceof File) || file.size === 0) return NextResponse.json({ error: "Pilih berkas Excel (.xlsx) atau CSV." }, { status: 400 });
  if (file.size > 2_000_000) return NextResponse.json({ error: "Berkas terlalu besar (maks 2 MB)." }, { status: 400 });

  let table: string[][];
  try {
    table = /\.csv$/i.test(file.name) ? parseCsv(await file.text()) : await readXlsx(await file.arrayBuffer());
  } catch {
    return NextResponse.json({ error: "Berkas tidak dapat dibaca. Gunakan template dari aplikasi (.xlsx atau .csv)." }, { status: 400 });
  }
  if (table.length < 2) return NextResponse.json({ error: "Berkas kosong. Isi data siswa di bawah baris judul." }, { status: 400 });
  if (table.length - 1 > MAX_ROWS) return NextResponse.json({ error: `Maksimal ${MAX_ROWS} baris per berkas.` }, { status: 400 });

  const header = table[0].map((h) => { const n = norm(h); return ALIAS[n] ?? n; });
  const col = (name: string) => header.indexOf(name);
  const missing = ["nama_lengkap", "jenjang", "kelas"].filter((c) => col(c) < 0);
  if (missing.length) return NextResponse.json({ error: `Kolom wajib tidak ditemukan: ${missing.join(", ")}. Gunakan template dari aplikasi.` }, { status: 400 });
  const cell = (r: string[], name: string) => (col(name) >= 0 ? (r[col(name)] ?? "").trim() : "");

  const admin = createAdminClient();
  const [{ data: tutors }, { data: existing }] = await Promise.all([
    admin.from("tutors").select("id, tutor_code").eq("is_active", true),
    admin.from("students").select("full_name, education_level, grade").eq("is_active", true),
  ]);
  const tutorByCode = new Map((tutors ?? []).map((t: any) => [String(t.tutor_code).toUpperCase(), t.id as string]));
  const keyOf = (n: string, l: string, g: number) => `${n.toLowerCase().replace(/\s+/g, " ").trim()}|${l}|${g}`;
  const existingKeys = new Set((existing ?? []).map((s: any) => keyOf(s.full_name, s.education_level, s.grade)));

  const items: Item[] = [];
  const seen = new Set<string>();
  const firstPw = new Map<string, string>();
  table.slice(1).forEach((r, idx) => {
    if (r.every((c) => !c || !c.trim())) return;
    const line = idx + 2;
    const msgs: string[] = [];
    const name = cell(r, "nama_lengkap");
    const levelRaw = cell(r, "jenjang").toUpperCase();
    const level = LEVELS.find((l) => l === levelRaw);
    let grade = Number(cell(r, "kelas"));
    if (level === "PAUD" && !cell(r, "kelas")) grade = 0;
    if (name.length < 2) msgs.push("Nama kosong atau terlalu pendek.");
    if (!level) msgs.push(`Jenjang "${cell(r, "jenjang")}" tidak dikenal (PAUD/SD/SMP/SMA).`);
    else if (!gradeMatchesLevel(level, grade)) msgs.push(`Kelas "${cell(r, "kelas")}" tidak sesuai jenjang ${level} (PAUD 0, SD 1–6, SMP 7–9, SMA 10–12).`);

    const username = cell(r, "username_orang_tua").toLowerCase();
    const password = cell(r, "password_orang_tua");
    if (username && !USERNAME_RE.test(username)) msgs.push("Username orang tua tidak valid (4–30 karakter: huruf kecil, angka, . - _).");
    if (password && password.length < 8) msgs.push("Password orang tua minimal 8 karakter.");
    if (password && !username) msgs.push("Password diisi tetapi username kosong.");

    const codes = cell(r, "kode_tutor").split(/[;,]/).map((c) => c.trim().toUpperCase()).filter(Boolean);
    const unknown = codes.filter((c) => !tutorByCode.has(c));
    const warn: string[] = unknown.length ? [`Kode tutor tidak ditemukan (dilewati): ${unknown.join(", ")}.`] : [];

    if (msgs.length) { items.push({ line, name: name || "(tanpa nama)", status: "error", messages: msgs }); return; }
    const key = keyOf(name, level!, grade);
    if (existingKeys.has(key)) { items.push({ line, name, status: "skip", messages: ["Siswa dengan nama, jenjang, dan kelas yang sama sudah ada."] }); return; }
    if (seen.has(key)) { items.push({ line, name, status: "skip", messages: ["Duplikat di dalam berkas ini."] }); return; }
    seen.add(key);
    if (username && password && !firstPw.has(username)) firstPw.set(username, password);
    items.push({
      line, name, status: "ok", messages: warn,
      d: { name, nickname: cell(r, "nama_panggilan"), level: level!, grade, classLabel: cell(r, "label_kelas"), school: cell(r, "sekolah"),
        tutorCodes: codes.filter((c) => tutorByCode.has(c)), parentName: cell(r, "nama_orang_tua"), username, password },
    });
  });

  const summary = (extra: Record<string, number> = {}) => ({
    total: items.length, ok: items.filter((i) => i.status === "ok").length,
    skipped: items.filter((i) => i.status === "skip").length, errors: items.filter((i) => i.status === "error").length, ...extra,
  });
  const rowsOut = () => items.map(({ line, name, status, messages }) => ({ line, name, status, messages }));

  if (mode === "check") {
    const usernames = Array.from(new Set(items.filter((i) => i.status === "ok" && i.d!.username).map((i) => i.d!.username)));
    const { data: have } = usernames.length ? await admin.from("parents").select("username").in("username", usernames) : { data: [] as any[] };
    const haveSet = new Set((have ?? []).map((p: any) => p.username));
    items.forEach((i) => { if (i.status === "ok" && i.d!.username && haveSet.has(i.d!.username)) i.messages.push(`Akun "${i.d!.username}" sudah ada: siswa akan dihubungkan ke akun itu.`); });
    return NextResponse.json({ mode, summary: summary({ newAccounts: usernames.filter((u) => !haveSet.has(u)).length }), rows: rowsOut() });
  }

  // ---------- simpan ----------
  const okItems = items.filter((i) => i.status === "ok");
  const byUser = new Map<string, Item[]>();
  okItems.forEach((i) => { if (i.d!.username) byUser.set(i.d!.username, [...(byUser.get(i.d!.username) ?? []), i]); });

  const accounts = new Map<string, { parentId?: string; created?: boolean; password?: string; error?: string }>();
  await pool(Array.from(byUser.keys()), 5, async (username) => {
    const first = byUser.get(username)![0].d!;
    const r = await ensureParentAccount(admin, {
      username, password: firstPw.get(username), fullName: first.parentName || undefined, generate: true, resetPassword: false,
    });
    accounts.set(username, r);
  });

  await pool(okItems, 6, async (it) => {
    const d = it.d!;
    const { data: s, error } = await admin.from("students").insert({
      full_name: d.name, nickname: d.nickname || null, education_level: d.level, grade: d.grade,
      class_label: d.classLabel || null, school_name: d.school || null,
    }).select("id").single();
    if (error || !s) { it.status = "error"; it.messages.push("Gagal menyimpan siswa."); return; }
    if (d.username) {
      const a = accounts.get(d.username);
      if (!a?.parentId) it.messages.push(`Siswa tersimpan, tetapi akun orang tua gagal: ${a?.error ?? "tidak diketahui"}.`);
      else if (!(await linkStudentParent(admin, s.id, a.parentId))) it.messages.push("Siswa tersimpan, tetapi gagal dihubungkan ke orang tua.");
    }
    if (d.tutorCodes.length) {
      const { error: te } = await admin.from("tutor_students").insert(d.tutorCodes.map((c) => ({ tutor_id: tutorByCode.get(c)!, student_id: s.id })));
      if (te) it.messages.push("Siswa tersimpan, tetapi penugasan tutor gagal.");
    }
  });

  const credentials = Array.from(accounts.entries())
    .filter(([, a]) => a.created && a.password)
    .map(([username, a]) => ({
      username, password: a.password!, parent_name: byUser.get(username)![0].d!.parentName,
      children: byUser.get(username)!.filter((i) => i.status === "ok").map((i) => i.name),
    }));
  const created = items.filter((i) => i.status === "ok").length;
  await logAdminAction(me.id, "admin:import_students", "students", null, {
    filename: file.name, created, skipped: items.filter((i) => i.status === "skip").length,
    errors: items.filter((i) => i.status === "error").length, parent_accounts_created: credentials.length,
  });
  return NextResponse.json({ mode, summary: summary({ created, newAccounts: credentials.length }), rows: rowsOut(), credentials });
}
