"use client";
import { useRef, useState } from "react";
import { Alert, Button } from "@/components/ui";

interface Row { line: number; name: string; status: "ok" | "skip" | "error"; messages: string[] }
interface Cred { username: string; password: string; parent_name: string; children: string[] }
interface Result {
  mode: "check" | "save";
  summary: { total: number; ok: number; skipped: number; errors: number; created?: number; newAccounts?: number };
  rows: Row[]; credentials?: Cred[];
}

export function ImportForm() {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [checked, setChecked] = useState<string>("");

  const fileKey = () => { const f = input.current?.files?.[0]; return f ? `${f.name}:${f.size}:${f.lastModified}` : ""; };

  async function run(mode: "check" | "save") {
    const file = input.current?.files?.[0];
    if (!file) { setError("Pilih berkas terlebih dahulu."); return; }
    setBusy(true); setError("");
    try {
      const fd = new FormData();
      fd.append("file", file); fd.append("mode", mode);
      const res = await fetch("/api/admin/impor-siswa", { method: "POST", body: fd });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json) { setError(json?.error ?? "Gagal memproses berkas."); return; }
      setResult(json);
      setChecked(mode === "check" ? fileKey() : "");
    } catch {
      setError("Koneksi gagal. Coba lagi.");
    } finally { setBusy(false); }
  }

  function downloadCredentials(list: Cred[]) {
    const esc = (s: string) => `"${s.replace(/"/g, '""')}"`;
    const csv = "\uFEFF" + ["username,password,nama_orang_tua,anak", ...list.map((c) => [c.username, c.password, c.parent_name, c.children.join("; ")].map(esc).join(","))].join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    a.download = "akun-orang-tua.csv";
    a.click();
    URL.revokeObjectURL(a.href);
  }

  const canSave = result?.mode === "check" && checked !== "" && checked === fileKey() && result.summary.ok > 0;
  const tone = { ok: "text-success", skip: "text-warning", error: "text-danger" } as const;
  const label = { ok: "Siap", skip: "Dilewati", error: "Salah" } as const;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <input ref={input} type="file" accept=".xlsx,.csv" onChange={() => { setResult(null); setChecked(""); setError(""); }}
          className="min-h-11 max-w-full text-sm file:mr-3 file:min-h-11 file:rounded-xl file:border-0 file:bg-lavender-soft file:px-4 file:text-sm file:font-semibold file:text-ink" />
        <Button type="button" variant="secondary" disabled={busy} onClick={() => run("check")}>{busy ? "Memproses…" : "1. Periksa berkas"}</Button>
        <Button type="button" disabled={busy || !canSave} onClick={() => run("save")}>2. Simpan ke database</Button>
      </div>
      {error && <Alert tone="error">{error}</Alert>}

      {result && (
        <div className="space-y-3">
          <Alert tone={result.summary.errors ? "warning" : "ok"}>
            {result.mode === "check" ? "Hasil pemeriksaan (belum disimpan): " : "Selesai disimpan: "}
            {result.summary.total} baris — {result.summary.ok} {result.mode === "check" ? "siap ditambahkan" : "tersimpan"}, {result.summary.skipped} dilewati, {result.summary.errors} salah.
            {result.summary.newAccounts ? ` ${result.summary.newAccounts} akun orang tua ${result.mode === "check" ? "akan dibuat" : "dibuat"}.` : ""}
          </Alert>

          {result.credentials && result.credentials.length > 0 && (
            <Alert tone="warning">
              <p className="mb-2 font-semibold">Password hanya ditampilkan sekarang. Unduh dan simpan, lalu bagikan ke orang tua.</p>
              <Button type="button" variant="secondary" onClick={() => downloadCredentials(result.credentials!)}>Unduh daftar akun (CSV)</Button>
            </Alert>
          )}

          <div className="max-h-96 overflow-auto rounded-xl border border-line">
            <table className="w-full min-w-[520px] text-sm">
              <thead className="sticky top-0 bg-background text-left text-xs uppercase text-muted">
                <tr><th className="px-3 py-2">Baris</th><th className="px-3 py-2">Nama</th><th className="px-3 py-2">Status</th><th className="px-3 py-2">Catatan</th></tr>
              </thead>
              <tbody className="divide-y divide-line">
                {result.rows.map((r) => (
                  <tr key={r.line}>
                    <td className="px-3 py-2">{r.line}</td>
                    <td className="px-3 py-2">{r.name}</td>
                    <td className={`px-3 py-2 font-semibold ${tone[r.status]}`}>{label[r.status]}</td>
                    <td className="px-3 py-2 text-xs">{r.messages.join(" ")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
