"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, ClipboardCheck, ClipboardPen, GraduationCap, History, LayoutDashboard, LogOut, Users } from "lucide-react";
import { Logo } from "@/components/logo";
import { cn } from "@/lib/cn";
import { logout } from "@/app/login/actions";

const ICONS = {
  dashboard: LayoutDashboard, students: Users, tutors: GraduationCap,
  verify: ClipboardCheck, book: BookOpen, form: ClipboardPen, history: History,
};
export interface NavItem { href: string; label: string; icon: keyof typeof ICONS; exact?: boolean }

export function Sidebar({ items, roleLabel, userName }: { items: NavItem[]; roleLabel: string; userName: string }) {
  const pathname = usePathname();
  return (
    <aside className="flex flex-col border-b border-line bg-white lg:fixed lg:inset-y-0 lg:left-0 lg:w-64 lg:border-b-0 lg:border-r">
      <div className="flex items-center justify-between gap-3 px-4 pt-3 lg:flex-col lg:items-start lg:px-5 lg:pt-5">
        <Logo size={72} className="lg:!w-28" />
        <div className="text-right lg:text-left">
          <p className="text-sm font-bold text-ink">KSE Learning Progress</p>
          <p className="text-xs text-muted">{roleLabel} · {userName}</p>
        </div>
      </div>
      <nav className="flex gap-1 overflow-x-auto px-3 py-3 lg:flex-1 lg:flex-col lg:py-5" aria-label="Menu utama">
        {items.map((item) => {
          const Icon = ICONS[item.icon];
          const active = item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-11 shrink-0 items-center gap-2.5 rounded-xl px-3 text-sm font-semibold transition",
                active ? "bg-lavender-soft text-ink" : "text-charcoal hover:bg-background",
              )}
            >
              <Icon className="h-4 w-4" aria-hidden /> {item.label}
            </Link>
          );
        })}
        <form action={logout} className="lg:hidden">
          <button className="flex min-h-11 shrink-0 items-center gap-2.5 rounded-xl px-3 text-sm font-semibold text-charcoal hover:bg-background">
            <LogOut className="h-4 w-4" aria-hidden /> Keluar
          </button>
        </form>
      </nav>
      <form action={logout} className="hidden border-t border-line p-3 lg:block">
        <button className="flex min-h-11 w-full items-center gap-2.5 rounded-xl px-3 text-sm font-semibold text-charcoal hover:bg-background">
          <LogOut className="h-4 w-4" aria-hidden /> Keluar
        </button>
      </form>
    </aside>
  );
}
