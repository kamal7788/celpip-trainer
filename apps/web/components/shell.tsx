"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { ThemeToggle } from "@/components/theme-toggle";
import { cn } from "@/components/ui";

const NAV = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/practice/writing", label: "Writing", badge: "Priority" },
  { href: "/practice/speaking", label: "Speaking" },
  { href: "/practice/listening", label: "Listening" },
  { href: "/practice/reading", label: "Reading" },
  { href: "/mock", label: "Mock" },
  { href: "/progress", label: "Progress" },
  { href: "/history", label: "History" },
  { href: "/settings", label: "Settings" },
];

export function Shell({
  email,
  targets,
  children,
}: {
  email: string;
  targets: { L: number; R: number; W: number; S: number };
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark" aria-hidden>
            C
          </div>
          <div className="brand-text">
            <div className="brand-name">CELPIP Trainer</div>
            <div className="brand-sub">Private prep</div>
          </div>
        </div>

        <nav className="nav" aria-label="Main">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "nav-link",
                (pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href))) && "active",
              )}
            >
              {item.label}
              {item.badge ? <span className="nav-badge hot">{item.badge}</span> : null}
            </Link>
          ))}
        </nav>

        <div className="sidebar-foot">
          <div className="target-chip">
            <span>Target</span>
            <b>
              {targets.L} · {targets.R} · {targets.W} · {targets.S}
            </b>
          </div>
          <div className="sidebar-email">{email}</div>
        </div>
      </aside>

      <div className="main">
        <div className="topbar">
          <span className="pill mono topbar-target">L{targets.L} · R{targets.R} · W{targets.W} · S{targets.S}</span>
          <ThemeToggle />
          <button className="btn btn-ghost btn-sm" onClick={() => signOut({ callbackUrl: "/login" })}>
            Sign out
          </button>
        </div>
        <main className="content">{children}</main>
      </div>
    </div>
  );
}
