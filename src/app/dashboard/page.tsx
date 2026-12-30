import type { Metadata } from "next";

import {
  AlertCircleIcon,
  CheckIcon,
  GoogleIcon,
  LockIcon,
  MinusIcon,
  ShieldCheckIcon,
  YouTubeIcon,
} from "@/components/icons";
import { requireUser } from "@/lib/auth";
import { formatDateUTC, getDisplayName, getFirstName } from "@/lib/format";
import {
  refreshGoogleCredentialIfNeeded,
  YOUTUBE_ANALYTICS_READONLY_SCOPE,
  YOUTUBE_READONLY_SCOPE,
  type GoogleConnection,
} from "@/lib/google-credentials";

export const metadata: Metadata = {
  title: "Overview",
};

type DashboardPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function DashboardPage({ searchParams }: DashboardPageProps) {
  const [user, params] = await Promise.all([requireUser(), searchParams]);
  const displayName = getDisplayName(user.name, user.email);
  const firstName = getFirstName(user.name);
  const showWelcome = params.welcome === "1";

  let connection: GoogleConnection;

  try {
    connection = await refreshGoogleCredentialIfNeeded(user.id);
  } catch (error) {
    console.error(
      "Unable to check Google credential status.",
      error instanceof Error ? error.name : "UnknownError",
    );
    connection = { status: "refresh_failed", expiresAt: null, refreshed: false };
  }

  const grantedScopes = new Set(user.youtubeScopes);

  const scopeRows = [
    {
      name: "YouTube Data API v3",
      shortScope: "youtube.readonly",
      scope: YOUTUBE_READONLY_SCOPE,
      description: "Channel, video, and playlist metadata.",
      granted: grantedScopes.has(YOUTUBE_READONLY_SCOPE),
    },
    {
      name: "YouTube Analytics API",
      shortScope: "yt-analytics.readonly",
      scope: YOUTUBE_ANALYTICS_READONLY_SCOPE,
      description: "Views, watch time, and audience reports.",
      granted: grantedScopes.has(YOUTUBE_ANALYTICS_READONLY_SCOPE),
    },
  ];
  const allScopesGranted = scopeRows.every((row) => row.granted);
  const connectionHealthy =
    allScopesGranted &&
    (connection.status === "connected" || connection.status === "refreshed");

  let connectionMessage: string | null = null;

  if (allScopesGranted) {
    if (connection.status === "reauth_required") {
      connectionMessage =
        "Google access expired and could not be renewed. Sign out and sign in again to reconnect.";
    } else if (connection.status === "refresh_failed") {
      connectionMessage =
        "MetricFlow could not refresh Google access just now. Reload the page, or sign in again if this continues.";
    } else if (connection.status === "not_connected") {
      connectionMessage =
        "No Google credential is stored for this account. Sign out and sign in again.";
    }
  }

  return (
    <div>
      {showWelcome ? (
        <div
          role="status"
          className="mb-6 flex items-start gap-3 rounded-2xl border border-success/20 bg-success/10 px-4 py-3.5"
        >
          <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-success/15 text-success">
            <CheckIcon className="size-3" />
          </span>
          <div>
            <p className="text-sm font-medium text-ink">Signed in successfully.</p>
            <p className="mt-0.5 text-xs leading-5 text-muted">
              Your Google account is connected. Review the read-only access below.
            </p>
          </div>
        </div>
      ) : null}

      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">
            Overview
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-[-0.035em] text-ink sm:text-4xl">
            {firstName ? `Welcome, ${firstName}.` : "Welcome to MetricFlow."}
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-muted">
            Your Google account is signed in. This workspace holds the read-only YouTube
            authorization that the analytics features will use next.
          </p>
        </div>

        <span className="inline-flex w-fit shrink-0 items-center gap-2 rounded-full border border-line bg-panel px-3.5 py-2 text-xs font-medium text-muted">
          <ShieldCheckIcon className="size-4 text-accent" />
          Read-only by design
        </span>
      </div>

      <section aria-label="Connection status" className="mt-8 grid gap-4 md:grid-cols-2">
        <article className="rounded-2xl border border-line bg-panel/80 p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-line bg-panel-raised">
                <GoogleIcon className="size-5" />
              </span>
              <div>
                <h2 className="text-sm font-semibold text-ink">Google account</h2>
                <p className="mt-0.5 text-xs text-subtle">
                  {connectionHealthy ? "Identity verified by Google" : "Needs attention"}
                </p>
              </div>
            </div>
            <span
              className={
                connectionHealthy
                  ? "inline-flex shrink-0 items-center gap-1.5 rounded-full border border-success/20 bg-success/10 px-2.5 py-1 text-[11px] font-medium text-success"
                  : "inline-flex shrink-0 items-center gap-1.5 rounded-full border border-warning/25 bg-warning/10 px-2.5 py-1 text-[11px] font-medium text-warning"
              }
            >
              {connectionHealthy ? (
                <CheckIcon className="size-3" />
              ) : (
                <AlertCircleIcon className="size-3" />
              )}
              {connectionHealthy ? "Connected" : "Action needed"}
            </span>
          </div>

          <dl className="mt-6 space-y-3.5 border-t border-line pt-5 text-sm">
            <div className="flex items-start justify-between gap-4">
              <dt className="shrink-0 text-muted">Name</dt>
              <dd className="text-right font-medium text-ink">{displayName}</dd>
            </div>
            <div className="flex items-start justify-between gap-4">
              <dt className="shrink-0 text-muted">Email</dt>
              <dd className="break-all text-right font-medium text-ink">{user.email}</dd>
            </div>
            <div className="flex items-start justify-between gap-4">
              <dt className="shrink-0 text-muted">Session started</dt>
              <dd className="text-right font-medium text-ink">
                {formatDateUTC(user.sessionCreatedAt)}
              </dd>
            </div>
          </dl>

          {connectionMessage ? (
            <div
              role="status"
              className="mt-5 rounded-xl border border-warning/25 bg-warning/10 p-3.5 text-xs leading-5 text-warning"
            >
              {connectionMessage}
            </div>
          ) : null}
        </article>

        <article className="rounded-2xl border border-line bg-panel/80 p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-line bg-panel-raised text-ink">
                <YouTubeIcon className="size-5" />
              </span>
              <div>
                <h2 className="text-sm font-semibold text-ink">YouTube access</h2>
                <p className="mt-0.5 text-xs text-subtle">Scopes granted at sign-in</p>
              </div>
            </div>
            <span
              className={
                allScopesGranted
                  ? "inline-flex shrink-0 items-center gap-1.5 rounded-full border border-accent/20 bg-accent/10 px-2.5 py-1 text-[11px] font-medium text-accent-strong"
                  : "inline-flex shrink-0 items-center gap-1.5 rounded-full border border-warning/25 bg-warning/10 px-2.5 py-1 text-[11px] font-medium text-warning"
              }
            >
              {allScopesGranted ? (
                <LockIcon className="size-3" />
              ) : (
                <AlertCircleIcon className="size-3" />
              )}
              {allScopesGranted ? "Read-only" : "Action needed"}
            </span>
          </div>

          <ul className="mt-6 space-y-4 border-t border-line pt-5">
            {scopeRows.map((row) => (
              <li key={row.scope} className="flex items-start gap-3">
                <span
                  className={
                    row.granted
                      ? "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-accent/15 text-accent"
                      : "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-warning/15 text-warning"
                  }
                >
                  {row.granted ? (
                    <CheckIcon className="size-3" />
                  ) : (
                    <MinusIcon className="size-3" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                    <p className="text-sm font-medium text-ink">{row.name}</p>
                    <code className="rounded-md border border-line bg-canvas/70 px-1.5 py-0.5 font-mono text-[10px] text-muted">
                      {row.shortScope}
                    </code>
                  </div>
                  <p className="mt-1 text-xs leading-5 text-subtle">{row.description}</p>
                </div>
              </li>
            ))}
          </ul>

          {!allScopesGranted ? (
            <div
              role="status"
              className="mt-5 rounded-xl border border-warning/25 bg-warning/10 p-3.5 text-xs leading-5 text-warning"
            >
              One or more YouTube scopes were not granted. Sign out and sign in again,
              then keep both YouTube permissions checked.
            </div>
          ) : null}

          <p className="mt-5 flex items-start gap-2 border-t border-line pt-4 text-xs leading-5 text-subtle">
            <LockIcon className="mt-0.5 size-3.5 shrink-0 text-muted" />
            Google tokens are encrypted at rest and never sent to the browser.
          </p>
        </article>
      </section>

      <section
        aria-labelledby="analytics-heading"
        className="mt-4 overflow-hidden rounded-2xl border border-line bg-panel/60"
      >
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <ShieldCheckIcon className="size-4 text-muted" />
            <h2 id="analytics-heading" className="text-sm font-semibold text-ink">
              Analytics
            </h2>
          </div>
          <span className="rounded-full border border-line bg-canvas/60 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-subtle">
            Not enabled
          </span>
        </div>

        <div className="flex flex-col items-center px-6 py-12 text-center sm:py-16">
          <div className="flex size-14 items-center justify-center rounded-2xl border border-line-strong bg-panel-raised text-muted">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="size-6"
              aria-hidden="true"
            >
              <path d="M4 19V5M4 19h16" />
              <path d="M7.5 15.5h2M12 15.5h2M16.5 15.5h1" />
              <path d="M7.5 11.5v-2M12 11.5V7M16.5 11.5V9" />
            </svg>
          </div>
          <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.18em] text-subtle">
            No data yet
          </p>
          <h3 className="mt-2 text-xl font-semibold tracking-[-0.025em] text-ink">
            Analytics come next
          </h3>
          <p className="mt-2 max-w-md text-sm leading-6 text-muted">
            Channel linking and synchronization are not part of this release. The
            dashboard does not fetch or display analytics data yet.
          </p>
        </div>
      </section>

      <div className="mt-6 flex flex-col gap-1 text-xs text-subtle sm:flex-row sm:items-center sm:justify-between">
        <p>Session expires {formatDateUTC(user.sessionExpiresAt)}</p>
        <p>Signed in with Google</p>
      </div>
    </div>
  );
}
