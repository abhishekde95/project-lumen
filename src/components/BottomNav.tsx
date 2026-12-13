"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, ClipboardList, HeartPulse, Settings } from "lucide-react";

const NAV_ITEMS = [
  { href: "/", label: "Today", icon: HeartPulse },
  { href: "/trends", label: "Trends", icon: BarChart3 },
  { href: "/report", label: "Checkup", icon: ClipboardList },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-md pb-safe dark:border-slate-800/90 dark:bg-slate-950/95">
      <div className="mx-auto flex max-w-5xl items-center justify-around px-2 pt-2">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              className={`flex min-w-[68px] flex-col items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-medium transition ${
                active
                  ? "bg-teal-100 text-teal-800 dark:bg-teal-400/15 dark:text-teal-300"
                  : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
              }`}
            >
              <Icon className="h-5 w-5" />
              <span>{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
