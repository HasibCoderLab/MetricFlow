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
    <li className="flex items-start gap-3 rounded-xl border border-line/80 bg-panel/50 px-3.5 py-3">
      <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg border border-line bg-panel-raised text-muted">
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <p className="text-sm font-medium text-ink">{title}</p>
          <code className="rounded-md border border-line bg-canvas/70 px-1.5 py-0.5 font-mono text-[10px] text-muted">
            {scope}
          </code>
        </div>
        <p className="mt-1 text-xs leading-5 text-subtle">{description}</p>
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
    <div className="relative isolate min-h-screen overflow-hidden bg-canvas">
      <div
        aria-hidden="true"
        className="hero-glow pointer-events-none absolute inset-x-0 top-0 h-[680px]"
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

          <Link
            href="/"
            className="rounded-xl px-3 py-2 text-sm font-medium text-muted transition hover:text-ink"
          >
            Back to home
          </Link>
        </header>

        <main className="mx-auto flex w-full max-w-6xl flex-1 items-center px-5 pb-16 pt-8 sm:px-8 sm:pt-12 lg:pb-24">
          <div className="grid w-full items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,460px)] lg:gap-16">
            <section aria-labelledby="login-info-heading" className="order-2 lg:order-1">
              <div className="inline-flex items-center gap-2 rounded-full border border-line bg-panel/70 px-3 py-1.5 text-xs font-medium text-muted backdrop-blur">
                <span className="size-1.5 rounded-full bg-accent shadow-[0_0_12px_rgba(180,240,106,0.7)]" />
                Google sign-in
              </div>

              <h1
                id="login-info-heading"
                className="mt-5 text-3xl font-semibold leading-[1.08] tracking-[-0.035em] text-ink sm:text-4xl lg:text-[2.75rem]"
              >
                One secure sign-in.
                <span className="block text-accent-strong">Read-only YouTube access.</span>
              </h1>

              <p className="mt-4 max-w-xl text-sm leading-6 text-muted sm:text-[15px] sm:leading-7">
                Continue with your Google account. Before you return to MetricFlow,
                Google shows the exact permissions this workspace asks for.
              </p>

              <div className="mt-7 max-w-xl rounded-2xl border border-line bg-panel/70 p-4 sm:p-5">
                <div className="flex items-center gap-2.5">
                  <ShieldCheckIcon className="size-4 text-accent" />
                  <h2 className="text-sm font-semibold text-ink">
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

                <p className="mt-4 flex items-start gap-2 border-t border-line pt-4 text-xs leading-5 text-subtle">
                  <LockIcon className="mt-0.5 size-3.5 shrink-0 text-muted" />
                  MetricFlow can read YouTube data. It cannot upload, edit, comment, or
                  delete anything on your channel.
                </p>
              </div>
            </section>

            <section aria-labelledby="login-card-heading" className="relative order-1 lg:order-2">
              <div
                aria-hidden="true"
                className="absolute -z-10 rounded-[36px] bg-accent/[0.045] blur-2xl"
              />

              <div className="rounded-[28px] border border-line bg-panel/90 p-2 shadow-[0_30px_80px_-30px_rgba(0,0,0,0.9)] backdrop-blur-sm">
                <div className="rounded-[21px] border border-line bg-[#090e13] p-6 sm:p-8">
                  <span className="flex size-11 items-center justify-center rounded-2xl border border-line-strong bg-panel-raised">
                    <LogoMark className="size-6" />
                  </span>

                  <p className="mt-6 text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">
                    Welcome back
                  </p>
                  <h2
                    id="login-card-heading"
                    className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-ink"
                  >
                    Sign in to MetricFlow
                  </h2>
                  <p className="mt-2.5 text-sm leading-6 text-muted">
                    Use Google to sign in and connect read-only YouTube access. No
                    password is needed.
                  </p>

                  {errorMessage ? (
                    <div
                      role="alert"
                      className="mt-6 flex items-start gap-2.5 rounded-xl border border-danger/25 bg-danger/10 px-3.5 py-3 text-xs leading-5 text-[#ffc9c9]"
                    >
                      <AlertCircleIcon className="mt-0.5 size-4 shrink-0" />
                      <p>{errorMessage}</p>
                    </div>
                  ) : null}

                  <div className="mt-6">
                    <GoogleSignInButton disabled={!configured} />
                  </div>

                  <p className="mt-5 flex items-start gap-2 text-xs leading-5 text-subtle">
                    <LockIcon className="mt-0.5 size-3.5 shrink-0" />
                    You will continue on Google&apos;s consent screen, then return to
                    your dashboard.
                  </p>

                  <div className="mt-6 border-t border-line pt-5">
                    <p className="text-xs leading-5 text-subtle">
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

        <footer className="border-t border-line/70">
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-5 py-5 text-xs text-subtle sm:flex-row sm:items-center sm:justify-between sm:px-8">
            <p>MetricFlow</p>
            <p>Google OAuth 2.0 · Read-only YouTube access</p>
          </div>
        </footer>
      </div>
    </div>
  );
}
