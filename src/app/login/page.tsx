import { Logo } from "@/components/logo";
import { LoginForm } from "./login-form";

export const metadata = { title: "Masuk — KSE Learning Progress" };

export default function LoginPage() {
  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      <section className="flex flex-col justify-center gap-6 bg-lavender-soft px-6 py-8 lg:px-16">
        <Logo size={160} className="max-lg:!w-24" />
        <div>
          <p className="text-sm font-semibold text-charcoal">Karunia Smart Education</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-ink">KSE Learning Progress</h1>
          <p className="mt-2 text-base text-charcoal">Monitoring Progress, Growing Potential</p>
        </div>
        <ul className="hidden space-y-2 text-sm text-charcoal lg:block">
          <li><b className="text-ink">Admin</b> — mengelola siswa, tutor, dan menyetujui penilaian.</li>
          <li><b className="text-ink">Tutor</b> — mengisi progres siswa setiap pertemuan.</li>
          <li><b className="text-ink">Orang tua</b> — melihat perkembangan anak yang sudah disetujui.</li>
        </ul>
      </section>
      <section className="flex items-center justify-center px-6 py-10">
        <div className="w-full max-w-sm space-y-6">
          <div>
            <h2 className="text-xl font-bold text-ink">Masuk</h2>
            <p className="mt-1 text-sm text-muted">Gunakan akun yang diberikan oleh admin KSE.</p>
          </div>
          <LoginForm />
        </div>
      </section>
    </main>
  );
}
