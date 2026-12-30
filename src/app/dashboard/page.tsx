import type { Metadata } from "next";
import { Suspense } from "react";

import { CheckIcon, ShieldCheckIcon, YouTubeIcon } from "@/components/icons";
import { AnalyticsSections, AnalyticsSkeleton } from "@/components/dashboard/analytics-sections";
import { ChannelOverview } from "@/components/dashboard/channel-overview";
import { ExportMenu } from "@/components/dashboard/export-menu";
import { RangeFilter } from "@/components/dashboard/range-filter";
import { SyncNowButton } from "@/components/dashboard/sync-now-button";
import { SyncStatus } from "@/components/dashboard/sync-status";
import { VideoSections } from "@/components/dashboard/video-sections";
import { SignOutButton } from "@/components/sign-out-button";
import { requireUser } from "@/lib/auth";
import { formatDateOnlyUTC, getFirstName } from "@/lib/format";
import {
  getConnectionState,
  getDashboardChannel,
  getRecentVideos,
  getSyncHistory,
  getTopVideos,
} from "@/lib/youtube/data";
import { getTodayUtcDateOnly, toDateOnlyString } from "@/lib/youtube/dates";
import { buildPresetRange, resolveAnalyticsRange } from "@/lib/youtube/range";

export const metadata: Metadata = {
  title: "Overview",
};

export const dynamic = "force-dynamic";

type DashboardPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function DashboardPage({ searchParams }: DashboardPageProps) {
  const [user, params] = await Promise.all([requireUser(), searchParams]);
  const resolution = resolveAnalyticsRange(params);
  const rangeError = resolution.ok ? null : resolution.error;
  const range = resolution.ok ? resolution.range : buildPresetRange("28d");
  const maxDate = toDateOnlyString(getTodayUtcDateOnly());

  const [channel, connection, syncHistory] = await Promise.all([
    getDashboardChannel(user.id),
    getConnectionState(user.id),
    getSyncHistory(user.id),
  ]);

  const topVideos = channel ? await getTopVideos(channel.id, 10) : [];
  const recentVideos = channel ? await getRecentVideos(channel.id, 6) : [];

  const showWelcome = params.welcome === "1";
  const firstName = getFirstName(user.name);

  if (!channel) {
    const needsReconnect = connection.status === "needs_reauth";

    return (
      <div className="space-y-6">
        {showWelcome ? (
          <div
            role="status"
            className="flex items-start gap-3 rounded-2xl border border-success/20 bg-success-light px-4 py-3.5"
          >
            <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-success-light text-success">
              <CheckIcon className="size-3" />
            </span>
            <div>
              <p className="text-sm font-medium text-text">Signed in successfully.</p>
              <p className="mt-0.5 text-xs leading-5 text-text-muted">
                Your Google account is connected with read-only YouTube access. Connect your
                channel to start collecting analytics.
              </p>
            </div>
          </div>
        ) : null}

        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
            Overview
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-[-0.035em] text-text sm:text-4xl">
            {firstName ? `Welcome, ${firstName}.` : "Welcome to MetricFlow."}
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-text-muted">
            MetricFlow uses the read-only YouTube access you granted at sign-in. No channel is
            stored for this account yet.
          </p>
        </div>

        <section
          aria-labelledby="connect-channel-heading"
          className="rounded-2xl border border-border bg-surface p-6 sm:p-8"
        >
          <div className="flex size-12 items-center justify-center rounded-2xl border border-border bg-surface-hover text-primary">
            <YouTubeIcon className="size-5" />
          </div>
          <h2
            id="connect-channel-heading"
            className="mt-4 text-xl font-semibold tracking-[-0.025em] text-text"
          >
            Connect your YouTube channel
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-6 text-text-muted">
            Run the first sync to discover your channel, import your uploads, and fetch the last
            365 days of YouTube Analytics.
          </p>

          {connection.lastError ? (
            <div
              role="status"
              className="mt-4 rounded-xl border border-warning/25 bg-warning-light px-4 py-3 text-xs leading-5 text-warning-ink"
            >
              {connection.lastError}
            </div>
          ) : null}

          {needsReconnect ? (
            <div className="mt-4 rounded-xl border border-warning/25 bg-warning-light px-4 py-3 text-xs leading-5 text-warning-ink">
              Google access expired or was revoked. Sign out and sign in again, then keep both
              YouTube permissions checked.
            </div>
          ) : null}

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <SyncNowButton label="Connect channel and sync" />
            {needsReconnect ? <SignOutButton variant="compact" /> : null}
          </div>

          <p className="mt-5 flex items-start gap-2 border-t border-border pt-4 text-xs leading-5 text-text-subtle">
            <ShieldCheckIcon className="mt-0.5 size-3.5 shrink-0 text-text-muted" />
            All YouTube requests run on the server. Google tokens stay encrypted and are never sent
            to the browser.
          </p>
        </section>

        <SyncStatus connection={connection} history={syncHistory} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {showWelcome ? (
        <div
          role="status"
          className="flex items-start gap-3 rounded-2xl border border-success/20 bg-success-light px-4 py-3.5"
        >
          <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-success-light text-success">
            <CheckIcon className="size-3" />
          </span>
          <div>
            <p className="text-sm font-medium text-text">Signed in successfully.</p>
            <p className="mt-0.5 text-xs leading-5 text-text-muted">
              Your Google account is connected. Channel data below comes from your YouTube channel.
            </p>
          </div>
        </div>
      ) : null}

      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
            Overview
          </p>
          <p className="mt-2 max-w-xl text-sm leading-6 text-text-muted">
            Read-only YouTube analytics. Lifetime channel statistics and date-range analytics are
            shown separately so their sources stay clear.
          </p>
        </div>
        <div className="shrink-0 sm:text-right">
          <SyncNowButton />
        </div>
      </header>

      <ChannelOverview channel={channel} />

      <section
        aria-label="Analytics controls"
        className="rounded-2xl border border-border bg-surface/50 p-4 sm:p-5"
      >
        <RangeFilter
          activeRange={range.key}
          startDate={range.startDate}
          endDate={range.endDate}
          maxDate={maxDate}
        />

        {rangeError ? (
          <div
            role="alert"
            className="mt-3 rounded-xl border border-warning/25 bg-warning-light px-4 py-3 text-xs leading-5 text-warning-ink"
          >
            {rangeError} Showing the last 28 days instead.
          </div>
        ) : null}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-4">
          <p className="text-xs text-text-subtle">
            Showing <span className="font-medium text-text-muted">{range.label}</span> (
            {formatDateOnlyUTC(range.startDate)} → {formatDateOnlyUTC(range.endDate)} UTC)
          </p>
          <ExportMenu
            rangeKey={range.key}
            startDate={range.startDate}
            endDate={range.endDate}
          />
        </div>
      </section>

      <Suspense
        key={`${range.key}-${range.startDate}-${range.endDate}`}
        fallback={<AnalyticsSkeleton />}
      >
        <AnalyticsSections userId={user.id} range={range} />
      </Suspense>

      <VideoSections topVideos={topVideos} recentVideos={recentVideos} />

      <SyncStatus connection={connection} history={syncHistory} />
    </div>
  );
}