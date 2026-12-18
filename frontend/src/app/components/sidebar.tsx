
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

type User = {
  firstName: string;
  lastName: string;
  role: string;
};

const navigation: { name: string; href: string; icon: string; managersOnly?: boolean }[] = [
  { name: "Overview", href: "/", icon: "▦" },
  { name: "Projects", href: "/projects", icon: "▤" },
  { name: "My Tasks", href: "/tasks", icon: "☑" },
  { name: "Reports", href: "/reports", icon: "◔" },
  { name: "Workload", href: "/workload", icon: "⚖", managersOnly: true },
  { name: "Teams", href: "/teams", icon: "♙" },
  { name: "Employees", href: "/users", icon: "♧" },
  { name: "Notifications", href: "/notifications", icon: "♧" },
];

export default function Sidebar() {
  const pathname = usePathname();
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    async function loadUser() {
      try {
        const response = await fetch("/api/auth/me", {
          cache: "no-store",
        });

        if (!response.ok) return;

        const data = await response.json();
        setUser(data.user ?? data);
      } catch (error) {
        console.error("Sidebar user error:", error);
      }
    }

    loadUser();
  }, []);

  const initials = user
    ? `${user.firstName?.[0] ?? ""}${user.lastName?.[0] ?? ""}`
    : "U";

  return (
    <aside className="hidden md:flex h-screen w-[260px] shrink-0 flex-col bg-[#111827] px-5 py-7 text-white">
      <Link href="/" className="mb-12 flex items-center gap-3 px-2">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 text-xl font-extrabold">
          W
        </div>
        <div>
          <h1 className="text-lg font-bold">WorkFlow</h1>
          <p className="text-[11px] text-slate-400">
            Management Platform
          </p>
        </div>
      </Link>

      <p className="mb-4 px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">
        Workspace
      </p>

      <nav className="space-y-2">
        {navigation
          // Workload is only for managers and admins
          .filter((item) => !item.managersOnly || (user !== null && user.role !== "EMPLOYEE"))
          .map((item) => {
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname === item.href ||
                pathname.startsWith(`${item.href}/`);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 rounded-xl px-4 py-3.5 text-[13px] font-medium transition ${
                active
                  ? "bg-blue-600 text-white shadow-lg"
                  : "text-slate-400 hover:bg-slate-800 hover:text-white"
              }`}
            >
              <span className="w-5 text-center text-base">
                {item.icon}
              </span>
              {item.name}
              {active && (
                <span className="ml-auto h-2 w-2 rounded-full bg-white" />
              )}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto flex items-center gap-3 border-t border-slate-700 pt-5">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-500 text-xs font-bold">
          {initials}
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">
            {user
              ? `${user.firstName} ${user.lastName}`
              : "Loading user..."}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            {user?.role ?? "Workspace member"}
          </p>
        </div>
      </div>
    </aside>
  );
}
