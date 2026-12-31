import type { Metadata } from "next";
import type { ReactNode } from "react";

import Link from "next/link";
import { redirect } from "next/navigation";

import { GoogleSignInButton } from "@/components/google-sign-in-button";
import {
  AlertCircleIcon,
  ChartIcon,
  LockIcon,
  LogoMark,
  MailIcon,
  ShieldCheckIcon,
  YouTubeIcon,
} from "@/components/icons";
import { AUTH_ERROR_MESSAGES, getAuthErrorMessage } from "@/lib/auth-errors";
import { getCurrentUser, isAuthConfigured } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Sign in",
};

export const dynamic = "force-dynamic";

type LoginPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

type PermissionRowProps = {
  icon: ReactNode;
  title: string;
  description: string;
  scope: string;
};

function PermissionRow({ icon, title, description, scope }: PermissionRowProps) {
  return (
    <li className="flex items-start gap-3 rounded-xl border border-border bg-surface px-3.5 py-3">
      <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-hover text-text-muted">
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <p className="text-sm font-medium text-text">{title}</p>
          <code className="rounded-md border border-border bg-background px-1.5 py-0.5 font-mono text-[10px] text-text-muted">
            {scope}
          </code>
        </div>
        <p className="mt-1 text-xs leading-5 text-text-subtle">{description}</p>
      </div>
    </li>
  );
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const [params, user] = await Promise.all([searchParams, getCurrentUser()]);

  if (user) {
    redirect("/dashboard");
  }

  const configured = isAuthConfigured();
  const errorMessage = configured
    ? getAuthErrorMessage(params.error)
    : AUTH_ERROR_MESSAGES.Configuration;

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

          <Link
            href="/"
            className="rounded-xl px-3 py-2 text-sm font-medium text-text-muted transition hover:text-text"
          >
            Back to home
          </Link>
        </header>

        <main className="mx-auto flex w-full max-w-6xl flex-1 items-center px-5 pb-16 pt-8 sm:px-8 sm:pt-12 lg:pb-24">
          <div className="grid w-full items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,460px)] lg:gap-16">
            <section aria-labelledby="login-info-heading" className="order-2 lg:order-1">
              <div className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-medium text-text-muted">
                <span className="size-1.5 rounded-full bg-primary" />
                Google sign-in
              </div>

              <h1
                id="login-info-heading"
                className="mt-5 text-3xl font-semibold leading-[1.08] tracking-[-0.035em] text-text sm:text-4xl lg:text-[2.75rem]"
              >
                One secure sign-in.
                <span className="block text-primary">Read-only YouTube access.</span>
              </h1>

              <p className="mt-4 max-w-xl text-sm leading-6 text-text-muted sm:text-[15px] sm:leading-7">
                Continue with your Google account. Before you return to MetricFlow,
                Google shows the exact permissions this workspace asks for.
              </p>

              <div className="mt-7 max-w-xl rounded-2xl border border-border bg-surface p-4 sm:p-5">
                <div className="flex items-center gap-2.5">
                  <ShieldCheckIcon className="size-4 text-primary" />
                  <h2 className="text-sm font-semibold text-text">
                    Access requested at sign-in
                  </h2>
                </div>

                <ul className="mt-4 space-y-2.5">
                  <PermissionRow
                    icon={<MailIcon className="size-4" />}
                    title="Google account"
                    description="Your name, email address, and profile picture."
                    scope="openid · email · profile"
                  />
                  <PermissionRow
                    icon={<YouTubeIcon className="size-4" />}
                    title="YouTube Data API"
                    description="Read channel, video, and playlist metadata."
                    scope="youtube.readonly"
                  />
                  <PermissionRow
                    icon={<ChartIcon className="size-4" />}
                    title="YouTube Analytics API"
                    description="Read performance and audience reports."
                    scope="yt-analytics.readonly"
                  />
                </ul>

                <p className="mt-4 flex items-start gap-2 border-t border-border pt-4 text-xs leading-5 text-text-subtle">
                  <LockIcon className="mt-0.5 size-3.5 shrink-0 text-text-muted" />
                  MetricFlow can read YouTube data. It cannot upload, edit, comment, or
                  delete anything on your channel.
                </p>
              </div>
            </section>

            <section aria-labelledby="login-card-heading" className="relative order-1 lg:order-2">
              <div className="rounded-[28px] border border-border bg-surface p-2 shadow-[0_10px_40px_-20px_rgba(0,0,0,0.08)]">
                <div className="rounded-[21px] border border-border bg-background p-6 sm:p-8">
                  <span className="flex size-11 items-center justify-center rounded-2xl border border-border bg-surface-hover">
                    <LogoMark className="size-6" />
                  </span>

                  <p className="mt-6 text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">
                    Welcome back
                  </p>
                  <h2
                    id="login-card-heading"
                    className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-text"
                  >
                    Sign in to MetricFlow
                  </h2>
                  <p className="mt-2.5 text-sm leading-6 text-text-muted">
                    Use Google to sign in and connect read-only YouTube access. No
                    password is needed.
                  </p>

                  {errorMessage ? (
                    <div
                      role="alert"
                      className="mt-6 flex items-start gap-2.5 rounded-xl border border-danger/25 bg-danger-light px-3.5 py-3 text-xs leading-5 text-danger-ink"
                    >
                      <AlertCircleIcon className="mt-0.5 size-4 shrink-0" />
                      <p>{errorMessage}</p>
                    </div>
                  ) : null}

                  <div className="mt-6">
                    <GoogleSignInButton disabled={!configured} />
                  </div>

                  <p className="mt-5 flex items-start gap-2 text-xs leading-5 text-text-subtle">
                    <LockIcon className="mt-0.5 size-3.5 shrink-0" />
                    You will continue on Google&apos;s consent screen, then return to
                    your dashboard.
                  </p>

                  <div className="mt-6 border-t border-border pt-5">
                    <p className="text-xs leading-5 text-text-subtle">
                      MetricFlow stores Google tokens encrypted and never sends them to
                      your browser. You can remove access at any time in your Google
                      Account.
                    </p>
                  </div>
                </div>
              </div>
            </section>
          </div>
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