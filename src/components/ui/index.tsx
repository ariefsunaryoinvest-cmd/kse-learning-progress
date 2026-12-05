import { cn } from "@/lib/cn";

// ===== Button =====
type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
const buttonStyles: Record<ButtonVariant, string> = {
  primary: "bg-turquoise text-white hover:bg-turquoise-dark",
  secondary: "border border-line bg-white text-ink hover:bg-lavender-soft",
  ghost: "text-charcoal hover:bg-lavender-soft",
  danger: "bg-danger text-white hover:opacity-90",
};
export function Button({
  variant = "primary", className, ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant }) {
  return (
    <button
      className={cn(
        "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50",
        buttonStyles[variant], className,
      )}
      {...props}
    />
  );
}

// ===== Card =====
export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("rounded-2xl border border-line bg-white p-5 shadow-card", className)} {...props} />;
}

// ===== Form =====
const fieldBase =
  "min-h-11 w-full rounded-xl border border-line bg-white px-3 text-base text-ink sm:text-sm placeholder:text-muted focus:border-turquoise";
export function Input({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(fieldBase, className)} {...props} />;
}
export function Select({ className, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={cn(fieldBase, className)} {...props} />;
}
export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-semibold text-ink">{label}</span>
      {children}
      {hint && <span className="block text-xs text-muted">{hint}</span>}
    </label>
  );
}

// ===== Badge =====
type BadgeTone = "neutral" | "lavender" | "success" | "warning" | "danger";
const badgeStyles: Record<BadgeTone, string> = {
  neutral: "bg-background text-charcoal",
  lavender: "bg-lavender-soft text-ink",
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  danger: "bg-danger-soft text-danger",
};
export function Badge({ tone = "neutral", children }: { tone?: BadgeTone; children: React.ReactNode }) {
  return (
    <span className={cn("inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold", badgeStyles[tone])}>
      {children}
    </span>
  );
}

// ===== Alert =====
export function Alert({ tone, children }: { tone: "ok" | "error" | "warning"; children: React.ReactNode }) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "rounded-xl border px-4 py-3 text-sm",
        tone === "ok" && "border-success/30 bg-success-soft text-success",
        tone === "error" && "border-danger/30 bg-danger-soft text-danger",
        tone === "warning" && "border-warning/30 bg-warning-soft text-warning",
      )}
    >
      {children}
    </div>
  );
}

// ===== Page header =====
export function PageHeader({ title, description, children }: { title: string; description?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      </div>
      {children}
    </div>
  );
}

// ===== Table (gulir horizontal di layar kecil) =====
export function TableWrap({ children }: { children: React.ReactNode }) {
  return <div className="overflow-x-auto rounded-2xl border border-line bg-white shadow-card">{children}</div>;
}
export const th = "px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-muted";
export const td = "px-4 py-3 text-sm text-ink align-middle";

// ===== Konfirmasi dua langkah tanpa JavaScript (untuk tindakan yang tidak bisa dibatalkan) =====
export function ConfirmAction({
  action, fields, label, message, confirmLabel,
}: {
  action: (formData: FormData) => void | Promise<void>;
  fields: Record<string, string>;
  label: string;
  message: string;
  confirmLabel: string;
}) {
  return (
    <details className="relative inline-block">
      <summary className="inline-flex min-h-11 cursor-pointer list-none items-center rounded-xl px-4 text-sm font-semibold text-danger hover:bg-danger-soft">
        {label}
      </summary>
      <div className="absolute right-0 z-10 mt-1 w-64 space-y-3 rounded-xl border border-line bg-white p-3 shadow-card">
        <p className="text-sm text-ink">{message}</p>
        <form action={action}>
          {Object.entries(fields).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
          <Button type="submit" variant="danger" className="w-full">{confirmLabel}</Button>
        </form>
      </div>
    </details>
  );
}

// ===== Textarea =====
export function Textarea({ className, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        "min-h-24 w-full rounded-xl border border-line bg-white px-3 py-2.5 text-base text-ink sm:text-sm placeholder:text-muted focus:border-turquoise",
        className,
      )}
      {...props}
    />
  );
}

// ===== Badge status penilaian & rekomendasi =====
const STATUS: Record<string, { tone: BadgeTone; label: string }> = {
  draft: { tone: "neutral", label: "Draft" },
  pending: { tone: "warning", label: "Menunggu persetujuan" },
  revision: { tone: "danger", label: "Perlu revisi" },
  approved: { tone: "success", label: "Disetujui" },
};
export function StatusBadge({ status }: { status: string }) {
  const s = STATUS[status] ?? { tone: "neutral" as BadgeTone, label: status };
  return <Badge tone={s.tone}>{s.label}</Badge>;
}
const RECS: Record<string, { tone: BadgeTone; label: string }> = {
  mengulang: { tone: "danger", label: "Perlu diulang" },
  penguatan: { tone: "warning", label: "Perlu penguatan" },
  lanjut: { tone: "success", label: "Lanjut" },
};
export function RecBadge({ rec }: { rec: string | null | undefined }) {
  if (!rec) return <span className="text-muted">—</span>;
  const r = RECS[rec];
  return r ? <Badge tone={r.tone}>{r.label}</Badge> : <Badge>{rec}</Badge>;
}

// ===== Tarikh tampilan =====
export const fmtDate = (d: string) =>
  d ? new Date(d + "T00:00:00").toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }) : "—";
