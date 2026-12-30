import { AlertCircleIcon, InfoIcon } from "@/components/icons";
import { BarChart, LineChart } from "@/components/dashboard/charts";
import { SectionHeading } from "@/components/dashboard/section-heading";
import { StatCard } from "@/components/dashboard/stat-card";
import { SyncNowButton } from "@/components/dashboard/sync-now-button";
import {
  formatCount,
  formatDateOnlyUTC,
  formatDuration,
  formatMinutes,
  formatPercent,
} from "@/lib/format";
import { getAnalyticsForRange } from "@/lib/youtube/analytics";
import type { AnalyticsRange } from "@/lib/youtube/range";

type AnalyticsSectionsProps = {
  userId: string;
  range: AnalyticsRange;
};

export function AnalyticsSkeleton() {
  return (
    <div aria-hidden="true" className="animate-pulse space-y-6">
      <div className="h-16 rounded-2xl border border-border bg-surface" />
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="h-28 rounded-2xl border border-border bg-surface" />
        <div className="h-28 rounded-2xl border border-border bg-surface" />
        <div className="h-28 rounded-2xl border border-border bg-surface" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="h-28 rounded-2xl border border-border bg-surface" />
        <div className="h-28 rounded-2xl border border-border bg-surface" />
        <div className="h-28 rounded-2xl border border-border bg-surface" />
        <div className="h-28 rounded-2xl border border-border bg-surface" />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="h-80 rounded-2xl border border-border bg-surface lg:col-span-2" />
        <div className="h-80 rounded-2xl border border-border bg-surface" />
        <div className="h-80 rounded-2xl border border-border bg-surface" />
      </div>
    </div>
  );
}

function formatNetChange(value: number): string {
  if (value > 0) {
    return `+${formatCount(value)}`;
  }

  return formatCount(value);
}

export async function AnalyticsSections({ userId, range }: AnalyticsSectionsProps) {
  const report = await getAnalyticsForRange(userId, range);
  const summary = report.summary;
  const points = report.points;
  const isDelayedRange =
    report.latestStoredDate !== null && report.latestStoredDate < range.endDate;

  if (report.error && points.length === 0) {
    const needsAuth = ["reauth_required", "not_connected", "missing_scope", "unauthorized"].includes(
      report.error.code,
    );

    return (
      <section
        aria-labelledby="analytics-error-heading"
        className="rounded-2xl border border-danger/25 bg-danger-light p-5 sm:p-6"
      >
        <div className="flex items-start gap-3">
          <AlertCircleIcon className="mt-0.5 size-5 shrink-0 text-danger" />
          <div className="min-w-0">
            <h2
              id="analytics-error-heading"
              className="text-sm font-semibold text-text"
            >
              Analytics could not be loaded
            </h2>
            <p className="mt-1 text-sm leading-6 text-danger-ink">{report.error.message}</p>
            {needsAuth ? (
              <p className="mt-2 text-xs leading-5 text-text-muted">
                Sign out and sign in again, then keep both YouTube permissions checked.
              </p>
            ) : (
              <div className="mt-3">
                <SyncNowButton variant="secondary" label="Retry with a sync" />
              </div>
            )}
          </div>
        </div>
      </section>
    );
  }

  if (!summary || points.length === 0) {
    return (
      <section
        aria-labelledby="analytics-empty-heading"
        className="rounded-2xl border border-border bg-surface px-6 py-10 text-center sm:py-12"
      >
        <div className="mx-auto flex size-12 items-center justify-center rounded-2xl border border-border bg-surface-hover text-text-muted">
          <BarChartIcon />
        </div>
        <h2
          id="analytics-empty-heading"
          className="mt-4 text-lg font-semibold tracking-[-0.02em] text-text"
        >
          No analytics data for this range yet
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-text-muted">
          Run a sync to collect daily analytics from the YouTube Analytics API. YouTube can delay
          analytics data by one to three days.
        </p>
        <div className="mt-5 flex justify-center">
          <SyncNowButton variant="secondary" />
        </div>
      </section>
    );
  }

  const hasSubscriberData = points.some(
    (point) => point.subscribersGained > 0 || point.subscribersLost > 0,
  );

  return (
    <div className="space-y-6">
      {report.notice ? (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-2xl border border-warning/25 bg-warning-light px-4 py-3 text-xs leading-5 text-warning-ink"
        >
          <InfoIcon className="mt-0.5 size-4 shrink-0" />
          <p>{report.notice}</p>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-text-subtle">
        <span>
          Date-range analytics · <span className="text-text-muted">{range.label}</span> (
          {formatDateOnlyUTC(range.startDate)} → {formatDateOnlyUTC(range.endDate)} UTC)
        </span>
        <span>
          {summary.daysWithData} {summary.daysWithData === 1 ? "day" : "days"} with data
        </span>
        {report.liveFetched ? <span>Fetched live from YouTube Analytics</span> : null}
      </div>

      {isDelayedRange ? (
        <div className="flex items-start gap-2.5 rounded-2xl border border-border bg-surface px-4 py-3 text-xs leading-5 text-text-muted">
          <InfoIcon className="mt-0.5 size-4 shrink-0 text-text-subtle" />
          <p>
            YouTube Analytics data is available through{" "}
            {formatDateOnlyUTC(report.latestStoredDate ?? range.endDate)}. Recent days can be
            delayed by one to three days.
          </p>
        </div>
      ) : null}

      <section aria-labelledby="subscribers-heading" className="space-y-3">
        <SectionHeading
          id="subscribers-heading"
          title="Subscriber Statistics"
          subtitle="Gained and lost subscribers in the selected date range · YouTube Analytics API"
        />
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard
            label="Subscribers gained"
            value={formatCount(summary.subscribersGained)}
            hint="New subscribers in this range"
            tone="positive"
          />
          <StatCard
            label="Subscribers lost"
            value={formatCount(summary.subscribersLost)}
            hint="Unsubscribes in this range"
            tone="negative"
          />
          <StatCard
            label="Net subscriber change"
            value={formatNetChange(summary.subscribersNet)}
            hint="Gained minus lost"
            tone={
              summary.subscribersNet > 0
                ? "positive"
                : summary.subscribersNet < 0
                  ? "negative"
                  : "default"
            }
          />
        </div>
      </section>

      <section aria-labelledby="views-heading" className="space-y-3">
        <SectionHeading
          id="views-heading"
          title="Views Analytics"
          subtitle="Views and engagement in the selected date range · YouTube Analytics API"
        />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Views" value={formatCount(summary.views)} hint="Views in this range" />
          <StatCard label="Likes" value={formatCount(summary.likes)} hint="Likes in this range" />
          <StatCard
            label="Comments"
            value={formatCount(summary.comments)}
            hint="Comments in this range"
          />
          <StatCard label="Shares" value={formatCount(summary.shares)} hint="Shares in this range" />
        </div>
      </section>

      <section aria-labelledby="watch-time-heading" className="space-y-3">
        <SectionHeading
          id="watch-time-heading"
          title="Watch Time Analytics"
          subtitle="Watch time in the selected date range · YouTube Analytics API"
        />
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard
            label="Estimated minutes watched"
            value={formatMinutes(summary.estimatedMinutesWatched)}
            hint="Total estimated watch time"
          />
          <StatCard
            label="Average view duration"
            value={
              summary.averageViewDuration === null
                ? "—"
                : formatDuration(summary.averageViewDuration)
            }
            hint="Watch time divided by views"
          />
          <StatCard
            label="Average view percentage"
            value={formatPercent(summary.averageViewPercentage)}
            hint="Average percentage of each video watched"
          />
        </div>
      </section>

      <section aria-labelledby="charts-heading" className="space-y-3">
        <SectionHeading
          id="charts-heading"
          title="Analytics Charts"
          subtitle="Daily values returned by the YouTube Analytics API. Only days with returned data appear."
        />
        <div className="grid gap-4 lg:grid-cols-2">
          <article className="rounded-2xl border border-border bg-surface p-5 sm:p-6 lg:col-span-2">
            <LineChart
              points={points.map((point) => ({ date: point.date, value: point.views }))}
              unit="count"
              title="Views per day"
              color="primary"
            />
          </article>
          <article className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
            <BarChart
              points={points.map((point) => ({
                date: point.date,
                value: point.estimatedMinutesWatched,
              }))}
              unit="minutes"
              title="Estimated minutes watched per day"
              color="blue"
            />
          </article>
          <article className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
            <BarChart
              points={points.map((point) => ({
                date: point.date,
                value: point.subscribersGained,
              }))}
              unit="count"
              title="Subscribers gained per day"
              color="warning"
            />
            {!hasSubscriberData ? (
              <p className="mt-2 text-[11px] text-text-subtle">
                YouTube Analytics returned zero subscriber changes for this range.
              </p>
            ) : null}
          </article>
        </div>
      </section>
    </div>
  );
}

function BarChartIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-5"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M4 19V5M4 19h16" />
      <path d="M8 16v-5M12 16V8M16 16v-3" />
    </svg>
  );
}