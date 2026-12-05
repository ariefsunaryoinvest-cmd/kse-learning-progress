import { requireRole, ROLE_LABEL } from "@/lib/auth";
import { Sidebar, type NavItem } from "@/components/sidebar";

const NAV: NavItem[] = [{ href: "/orangtua", label: "Beranda", icon: "dashboard", exact: true }];

export default async function ParentLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireRole("parent");
  return (
    <div className="min-h-screen lg:pl-64">
      <Sidebar items={NAV} roleLabel={ROLE_LABEL.parent} userName={profile.full_name} />
      <main className="mx-auto max-w-3xl p-4 sm:p-6 lg:p-8">{children}</main>
    </div>
  );
}
