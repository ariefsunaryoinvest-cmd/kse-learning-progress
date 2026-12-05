import { requireRole, ROLE_LABEL } from "@/lib/auth";
import { Sidebar, type NavItem } from "@/components/sidebar";

const NAV: NavItem[] = [
  { href: "/admin", label: "Dashboard", icon: "dashboard", exact: true },
  { href: "/admin/penilaian", label: "Pusat Verifikasi", icon: "verify" },
  { href: "/admin/siswa", label: "Siswa", icon: "students" },
  { href: "/admin/tutor", label: "Tutor", icon: "tutors" },
  { href: "/admin/kurikulum", label: "Kurikulum", icon: "book" },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireRole("manager");
  return (
    <div className="min-h-screen lg:pl-64">
      <Sidebar items={NAV} roleLabel={ROLE_LABEL.manager} userName={profile.full_name} />
      <main className="mx-auto max-w-6xl p-4 sm:p-6 lg:p-8">{children}</main>
    </div>
  );
}
