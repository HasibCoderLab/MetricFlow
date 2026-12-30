import type { ReactNode } from "react";

import Link from "next/link";

import { ChartIcon, LogoMark, ShieldCheckIcon } from "@/components/icons";
import { SignOutButton } from "@/components/sign-out-button";
import { requireUser } from "@/lib/auth";
import { getDisplayName, getInitials } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();
  const displayName = getDisplayName(user.name, user.email);
  const initials = getInitials(user.name, user.email);

  return (
    <div className="min-h-screen bg-background text-text lg:grid lg:grid-cols-[272px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-screen flex-col overflow-y-auto border-r border-border bg-surface/70 px-4 py-5 lg:flex">
        <Link
          href="/"
          className="flex items-center gap-2.5 rounded-xl px-2.5 py-1.5"
          aria-label="MetricFlow home"
        >
          <LogoMark className="size-8" />
          <span className="text-[15px] font-semibold tracking-[-0.02em] text-text">
            MetricFlow
          </span>
        </Link>

        <div className="mt-8 flex-1">
          <p className="px-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-text-subtle">
            Workspace
          </p>
          <nav aria-label="Dashboard" className="mt-2">
            <Link
              href="/dashboard"
              aria-current="page"
              className="flex items-center gap-2.5 rounded-xl border border-primary/20 bg-primary/10 px-3 py-2.5 text-sm font-medium text-primary"
            >
              <ChartIcon className="size-4" />
              Overview
            </Link>
          </nav>

          <div className="mt-6 rounded-2xl border border-border bg-background/50 p-3.5">
            <div className="flex items-center gap-2 text-xs font-medium text-text-muted">
              <ShieldCheckIcon className="size-4 text-primary" />
              Read-only access
            </div>
            <p className="mt-2 text-xs leading-5 text-text-subtle">
              Google permissions cover identity and the YouTube read-only scopes. Tokens stay
              encrypted on the server.
            </p>
          </div>
        </div>

        <div className="border-t border-border pt-4">
          <div className="flex items-center gap-3 px-1.5">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-xs font-semibold text-primary">
              {initials}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-text">{displayName}</p>
              <p className="truncate text-xs text-text-subtle">{user.email}</p>
            </div>
          </div>
          <div className="mt-3">
            <SignOutButton variant="sidebar" />
          </div>
        </div>
      </aside>

      <div className="flex min-h-screen min-w-0 flex-col">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-border bg-background/85 px-5 py-3 backdrop-blur-md lg:px-10 lg:py-4">
          <Link
            href="/"
            className="flex items-center gap-2.5 lg:hidden"
            aria-label="MetricFlow home"
          >
            <LogoMark className="size-7" />
            <span className="text-sm font-semibold tracking-[-0.02em] text-text">
              MetricFlow
            </span>
          </Link>

          <div className="hidden items-center gap-2 text-sm lg:flex">
            <span className="text-text-subtle">Workspace</span>
            <span aria-hidden="true" className="text-border-strong">
              /
            </span>
            <span className="font-medium text-text">Overview</span>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-medium text-text-muted sm:inline-flex">
              <span className="size-1.5 rounded-full bg-success" />
              Session active
            </span>
            <div className="lg:hidden">
              <SignOutButton variant="compact" />
            </div>
          </div>
        </header>

        <main className="flex-1 px-5 py-8 sm:px-7 lg:px-10 lg:py-10">
          <div className="mx-auto w-full max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
  );
}