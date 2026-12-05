import { requireRole, ROLE_LABEL } from "@/lib/auth";
import { Sidebar, type NavItem } from "@/components/sidebar";

const NAV: NavItem[] = [
  { href: "/tutor", label: "Beranda", icon: "dashboard", exact: true },
  { href: "/tutor/penilaian/baru", label: "Penilaian Baru", icon: "form" },
  { href: "/tutor/riwayat", label: "Riwayat", icon: "history" },
];

export default async function TutorLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireRole("tutor");
  return (
    <div className="min-h-screen lg:pl-64">
      <Sidebar items={NAV} roleLabel={ROLE_LABEL.tutor} userName={profile.full_name} />
      <main className="mx-auto max-w-4xl p-4 sm:p-6 lg:p-8">{children}</main>
    </div>
  );
}
