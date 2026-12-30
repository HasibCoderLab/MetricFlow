import type { ReactNode } from "react";

import Link from "next/link";

import {
  AlertCircleIcon,
  ArrowRightIcon,
  ArrowUpRightIcon,
  ChartIcon,
  GoogleIcon,
  LockIcon,
  LogoMark,
  MailIcon,
  ShieldCheckIcon,
  YouTubeIcon,
} from "@/components/icons";
import { getCurrentUser } from "@/lib/auth";
import { getAuthErrorMessage } from "@/lib/auth-errors";

export const dynamic = "force-dynamic";

type HomePageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

type ScopeRowProps = {
  icon: ReactNode;
  title: string;
  description: string;
  scope?: string;
};

function ScopeRow({ icon, title, description, scope }: ScopeRowProps) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-line/80 bg-panel/50 px-3.5 py-3">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-line bg-panel-raised text-muted">
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-ink">{title}</p>
        <p className="mt-0.5 text-xs leading-5 text-subtle">{description}</p>
      </div>
      {scope ? (
        <code className="hidden shrink-0 rounded-md border border-line bg-canvas/70 px-1.5 py-1 font-mono text-[10px] text-muted xl:block">
          {scope}
        </code>
      ) : null}
    </div>
  );
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const [params, user] = await Promise.all([searchParams, getCurrentUser()]);
  const authError = getAuthErrorMessage(params.authError);
  const primaryCtaClasses =
    "group inline-flex h-12 items-center justify-center gap-2.5 rounded-xl px-5 text-sm font-semibold transition active:translate-y-px";

  return (
    <div className="relative isolate min-h-screen overflow-hidden bg-canvas">
      <div
        aria-hidden="true"
        className="hero-glow pointer-events-none absolute inset-x-0 top-0 h-[660px]"
      />
      <div
        aria-hidden="true"
        className="grid-fade pointer-events-none absolute inset-x-0 top-0 h-[640px]"
      />

      <div className="relative z-10 flex min-h-screen flex-col">
        <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5 sm:px-8 lg:py-6">
          <Link
            href="/"
            className="flex items-center gap-2.5 rounded-xl"
            aria-label="MetricFlow home"
          >
            <LogoMark className="size-8" />
            <span className="text-[17px] font-semibold tracking-[-0.025em] text-ink">
              MetricFlow
            </span>
          </Link>

          <nav aria-label="Primary">
            {user ? (
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-xl border border-line bg-panel/70 px-3.5 py-2 text-sm font-medium text-ink transition hover:border-line-strong hover:bg-panel-raised"
              >
                Open dashboard
                <ArrowUpRightIcon className="size-4 text-accent" />
              </Link>
            ) : (
              <a
                href="/api/auth/google"
                className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-muted transition hover:text-ink"
              >
                Sign in
                <ArrowRightIcon className="size-4" />
              </a>
            )}
          </nav>
        </header>

        <main className="mx-auto flex w-full max-w-6xl flex-1 items-center px-5 pb-16 pt-10 sm:px-8 sm:pt-16 lg:pb-24 lg:pt-20">
          <div className="grid w-full items-center gap-14 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] lg:gap-16">
            <section aria-labelledby="hero-heading">
              <div className="inline-flex items-center gap-2 rounded-full border border-line bg-panel/70 px-3 py-1.5 text-xs font-medium text-muted backdrop-blur">
                <span className="size-1.5 rounded-full bg-accent shadow-[0_0_12px_rgba(180,240,106,0.7)]" />
                YouTube analytics workspace
              </div>

              <h1
                id="hero-heading"
                className="mt-6 text-[2.75rem] font-semibold leading-[1.03] tracking-[-0.045em] text-ink sm:text-6xl lg:text-[4.15rem]"
              >
                YouTube analytics,
                <span className="block text-accent-strong">brought into focus.</span>
              </h1>

              <p className="mt-6 max-w-xl text-base leading-7 text-muted sm:text-[17px] sm:leading-8">
                Sign in with Google and grant read-only access to YouTube data and
                analytics. MetricFlow keeps that authorization secure and gives you a
                clean workspace to build on.
              </p>

              {authError ? (
                <div
                  role="alert"
                  className="mt-7 flex max-w-xl items-start gap-3 rounded-2xl border border-danger/25 bg-danger/10 px-4 py-3.5 text-sm leading-6 text-[#ffc9c9]"
                >
                  <AlertCircleIcon className="mt-0.5 size-4 shrink-0" />
                  <p>{authError}</p>
                </div>
              ) : null}

              <div className="mt-8">
                {user ? (
                  <Link
                    href="/dashboard"
                    className={`${primaryCtaClasses} bg-accent text-accent-ink shadow-[0_14px_40px_-16px_rgba(180,240,106,0.7)] hover:bg-accent-strong`}
                  >
                    Open dashboard
                    <ArrowRightIcon className="size-4 transition group-hover:translate-x-0.5" />
                  </Link>
                ) : (
                  <a
                    href="/api/auth/google"
                    className={`${primaryCtaClasses} bg-[#f2f5f8] text-[#0a0c0f] shadow-[0_16px_44px_-18px_rgba(255,255,255,0.45)] hover:bg-white`}
                  >
                    <GoogleIcon className="size-[18px]" />
                    Continue with Google
                    <ArrowRightIcon className="size-4 transition group-hover:translate-x-0.5" />
                  </a>
                )}

                <p className="mt-4 flex items-start gap-2 text-xs leading-5 text-subtle">
                  <LockIcon className="mt-0.5 size-3.5 shrink-0" />
                  Read-only YouTube access. MetricFlow cannot change your channel.
                </p>
              </div>
            </section>

            <section aria-label="Google access requested at sign-in" className="relative">
              <div
                aria-hidden="true"
                className="absolute -inset-4 -z-10 rounded-[36px] bg-accent/[0.045] blur-2xl"
              />

              <div className="rounded-[28px] border border-line bg-panel/85 p-2 shadow-[0_30px_80px_-30px_rgba(0,0,0,0.9)] backdrop-blur-sm">
                <div className="rounded-[21px] border border-line bg-[#090e13] p-5 sm:p-6">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span className="flex size-8 items-center justify-center rounded-lg border border-line bg-panel-raised text-accent">
                        <ShieldCheckIcon className="size-4" />
                      </span>
                      <div>
                        <p className="text-sm font-medium text-ink">Google access</p>
                        <p className="text-xs text-subtle">Requested at sign-in</p>
                      </div>
                    </div>
                    <span className="rounded-full border border-accent/20 bg-accent/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-accent-strong">
                      Read-only
                    </span>
                  </div>

                  <div className="mt-6 space-y-2.5">
                    <ScopeRow
                      icon={<MailIcon className="size-4" />}
                      title="Google account"
                      description="Name, email address, and profile"
                    />
                    <ScopeRow
                      icon={<YouTubeIcon className="size-4" />}
                      title="YouTube Data API"
                      description="Channel and video metadata"
                      scope="youtube.readonly"
                    />
                    <ScopeRow
                      icon={<ChartIcon className="size-4" />}
                      title="YouTube Analytics API"
                      description="Performance and audience reports"
                      scope="yt-analytics.readonly"
                    />
                  </div>

                  <div className="mt-6 rounded-xl border border-line bg-panel/70 p-4">
                    <div className="flex items-start gap-3">
                      <LockIcon className="mt-0.5 size-4 shrink-0 text-accent" />
                      <p className="text-xs leading-5 text-muted">
                        MetricFlow can <span className="font-medium text-ink">read</span>{" "}
                        YouTube data. It cannot upload, edit, comment, or delete.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <p className="mt-4 text-center text-[11px] text-subtle">
                Analytics sync is not enabled in this first scaffold.
              </p>
            </section>
          </div>
        </main>

        <footer className="border-t border-line/70">
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-5 py-5 text-xs text-subtle sm:flex-row sm:items-center sm:justify-between sm:px-8">
            <p>MetricFlow</p>
            <p>Google OAuth 2.0 · YouTube read-only access</p>
          </div>
        </footer>
      </div>
    </div>
  );
}
