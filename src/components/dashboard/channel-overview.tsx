import { ArrowUpRightIcon, YouTubeIcon } from "@/components/icons";
import { StatCard } from "@/components/dashboard/stat-card";
import { formatCount, formatDateUTC, formatDateTimeUTC } from "@/lib/format";
import type { DashboardChannel } from "@/lib/youtube/data";

export function ChannelOverview({ channel }: { channel: DashboardChannel }) {
  return (
    <section
      aria-labelledby="channel-overview-heading"
      className="rounded-2xl border border-border bg-surface p-5 sm:p-6"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-4">
          {channel.thumbnailUrl ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={channel.thumbnailUrl}
              alt={`${channel.title} channel avatar`}
              width={64}
              height={64}
              className="size-16 shrink-0 rounded-2xl border border-border bg-surface-hover object-cover"
            />
          ) : (
            <span className="flex size-16 shrink-0 items-center justify-center rounded-2xl border border-border bg-surface-hover text-text-muted">
              <YouTubeIcon className="size-6" />
            </span>
          )}

          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">
              Channel Overview
            </p>
            <h1
              id="channel-overview-heading"
              className="mt-1.5 truncate text-2xl font-semibold tracking-[-0.03em] text-text sm:text-3xl"
            >
              {channel.title}
            </h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-text-subtle">
              {channel.customUrl ? (
                <span className="font-medium text-text-muted">{channel.customUrl}</span>
              ) : null}
              <span className="font-mono text-[11px] text-text-muted">{channel.youtubeChannelId}</span>
              {channel.publishedAt ? (
                <span>Joined {formatDateUTC(new Date(channel.publishedAt))}</span>
              ) : null}
            </div>
          </div>
        </div>

        <a
          href={`https://www.youtube.com/channel/${channel.youtubeChannelId}`}
          target="_blank"
          rel="noreferrer noopener"
          className="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-lg border border-border bg-surface-hover px-3 py-2 text-xs font-medium text-text-muted transition hover:border-border-strong hover:text-text"
        >
          Open on YouTube
          <ArrowUpRightIcon className="size-3.5" />
        </a>
      </div>

      {channel.description ? (
        <p className="mt-4 line-clamp-3 whitespace-pre-line text-sm leading-6 text-text-muted">
          {channel.description}
        </p>
      ) : null}

      <div className="mt-6 border-t border-border pt-5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-text-subtle">
          Lifetime channel statistics · YouTube Data API
        </p>
        <div className="mt-3 grid gap-4 sm:grid-cols-3">
          <StatCard
            label="Subscribers"
            value={
              channel.hiddenSubscriberCount
                ? "Hidden"
                : formatCount(channel.subscriberCount)
            }
            hint={
              channel.hiddenSubscriberCount
                ? "This channel hides its subscriber count."
                : "Current total"
            }
          />
          <StatCard
            label="Total views"
            value={formatCount(channel.viewCount)}
            hint="Channel lifetime views"
          />
          <StatCard
            label="Videos"
            value={formatCount(channel.videoCount)}
            hint="Public videos on the channel"
          />
        </div>
      </div>

      <p className="mt-4 text-[11px] leading-5 text-text-subtle">
        {channel.lastSyncedAt
          ? `Last synced ${formatDateTimeUTC(channel.lastSyncedAt)}. `
          : "This channel has not been synced yet. "}
        Lifetime statistics come from the YouTube Data API. They are separate from the date-range
        analytics below.
      </p>
    </section>
  );
}