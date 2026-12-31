import Link from "next/link";

import {
  ArrowRightIcon,
  ChartIcon,
  GoogleIcon,
  LockIcon,
  LogoMark,
  ShieldCheckIcon,
} from "@/components/icons";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

const featureCards = [
  {
    icon: ShieldCheckIcon,
    title: "Read-only by design",
    description:
      "MetricFlow asks Google only for read-only YouTube data and analytics permissions. It cannot change your channel.",
  },
  {
    icon: LockIcon,
    title: "Encrypted at rest",
    description:
      "Google access and refresh tokens are encrypted before they are stored. Your browser only receives a secure session cookie.",
  },
  {
    icon: ChartIcon,
    title: "Ready for the next phase",
    description:
      "This first release covers sign-in, consent, and account status. Analytics sync and reports are not enabled yet.",
  },
];

export default async function HomePage() {
  const user = await getCurrentUser();

  return (
    <div className="relative isolate min-h-screen overflow-hidden bg-background">
      <div className="relative z-10 flex min-h-screen flex-col">
        <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5 sm:px-8 lg:py-6">
          <Link
            href="/"
            className="flex items-center gap-2.5 rounded-xl"
            aria-label="MetricFlow home"
          >
            <LogoMark className="size-8" />
            <span className="text-[17px] font-semibold tracking-[-0.025em] text-text">
              MetricFlow
            </span>
          </Link>

          <nav aria-label="Primary">
            {user ? (
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-xl border border-border bg-surface px-3.5 py-2 text-sm font-medium text-text transition hover:border-border-strong hover:bg-surface-hover"
              >
                Open dashboard
                <ArrowRightIcon className="size-4 text-primary" />
              </Link>
            ) : (
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-xl border border-border bg-surface px-3.5 py-2 text-sm font-medium text-text transition hover:border-border-strong hover:bg-surface-hover"
              >
                Sign in
                <ArrowRightIcon className="size-4 text-text-muted" />
              </Link>
            )}
          </nav>
        </header>

        <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-5 pb-16 pt-12 sm:px-8 sm:pt-16 lg:pb-24 lg:pt-20">
          <section aria-labelledby="hero-heading" className="mx-auto max-w-3xl text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-medium text-text-muted backdrop-blur">
              <span className="size-1.5 rounded-full bg-primary" />
              YouTube analytics workspace
            </div>

            <h1
              id="hero-heading"
              className="mt-6 text-4xl font-semibold leading-[1.05] tracking-[-0.045em] text-text sm:text-6xl lg:text-[4.25rem]"
            >
              YouTube analytics,
              <span className="block text-primary">brought into focus.</span>
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-base leading-7 text-text-muted sm:text-[17px] sm:leading-8">
              MetricFlow is a focused workspace for YouTube analytics. Start with secure
              Google sign-in and read-only YouTube access. Analytics tools arrive in the
              next phase.
            </p>

            <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
              {user ? (
                <Link
                  href="/dashboard"
                  className="inline-flex h-12 items-center justify-center gap-2.5 rounded-xl bg-primary px-6 text-sm font-semibold text-primary-ink shadow-[0_14px_40px_-16px_rgba(37,99,235,0.4)] transition hover:bg-primary-hover"
                >
                  Open dashboard
                  <ArrowRightIcon className="size-4" />
                </Link>
              ) : (
                <Link
                  href="/login"
                  className="inline-flex h-12 items-center justify-center gap-2.5 rounded-xl bg-surface px-6 text-sm font-semibold text-text shadow-[0_4px_12px_-4px_rgba(0,0,0,0.08)] border border-border transition hover:bg-surface-hover"
                >
                  <GoogleIcon className="size-[18px]" />
                  Continue with Google
                  <ArrowRightIcon className="size-4" />
                </Link>
              )}
            </div>

            <p className="mt-4 flex items-center justify-center gap-2 text-xs leading-5 text-text-subtle">
              <LockIcon className="size-3.5 shrink-0" />
              Read-only access. Encrypted tokens. No channel changes.
            </p>
          </section>

          <section
            aria-label="How MetricFlow protects your Google access"
            className="mx-auto mt-16 grid w-full max-w-5xl gap-4 sm:mt-20 md:grid-cols-3"
          >
            {featureCards.map(({ icon: Icon, title, description }) => (
              <article
                key={title}
                className="rounded-2xl border border-border bg-surface/65 p-5 sm:p-6"
              >
                <span className="flex size-10 items-center justify-center rounded-xl border border-border bg-surface-hover text-primary">
                  <Icon className="size-[18px]" />
                </span>
                <h2 className="mt-4 text-sm font-semibold text-text">{title}</h2>
                <p className="mt-2 text-xs leading-5 text-text-muted sm:text-[13px] sm:leading-6">
                  {description}
                </p>
              </article>
            ))}
          </section>
        </main>

        <footer className="border-t border-border/70">
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-5 py-5 text-xs text-text-subtle sm:flex-row sm:items-center sm:justify-between sm:px-8">
            <p>MetricFlow</p>
            <nav aria-label="Legal" className="flex gap-4">
              <Link href="/privacy-policy" className="transition hover:text-text">
                Privacy Policy
              </Link>
              <Link href="/terms-of-service" className="transition hover:text-text">
                Terms of Service
              </Link>
            </nav>
            <p>Google OAuth 2.0 · Read-only YouTube access</p>
          </div>
        </footer>
      </div>
    </div>
  );
}