import { VideoIcon } from "@/components/icons";
import { SectionHeading } from "@/components/dashboard/section-heading";
import {
  formatCount,
  formatDateUTC,
  formatDuration,
  formatPercent,
} from "@/lib/format";
import type { DashboardVideo } from "@/lib/youtube/data";

type VideoSectionsProps = {
  topVideos: DashboardVideo[];
  recentVideos: DashboardVideo[];
};

function VideoThumbnail({
  video,
  className,
}: {
  video: DashboardVideo;
  className: string;
}) {
  if (!video.thumbnailUrl) {
    return (
      <span
        className={`flex shrink-0 items-center justify-center bg-surface-hover text-text-subtle ${className}`}
      >
        <VideoIcon className="size-4" />
      </span>
    );
  }

  return (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      src={video.thumbnailUrl}
      alt=""
      loading="lazy"
      className={`shrink-0 bg-surface-hover object-cover ${className}`}
    />
  );
}

export function VideoSections({ topVideos, recentVideos }: VideoSectionsProps) {
  return (
    <div className="space-y-6">
      <section aria-labelledby="video-performance-heading" className="space-y-3">
        <SectionHeading
          id="video-performance-heading"
          title="Video Performance"
          subtitle="Lifetime per-video statistics from the YouTube Data API · top videos by views"
        />

        {topVideos.length === 0 ? (
          <div className="rounded-2xl border border-border bg-surface px-5 py-8 text-center text-sm text-text-muted">
            No videos are stored yet. Run a sync to import your uploads.
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-border bg-surface">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-[11px] uppercase tracking-[0.12em] text-text-subtle">
                    <th scope="col" className="px-5 py-3 font-medium">
                      Video
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium">
                      Published
                    </th>
                    <th scope="col" className="px-4 py-3 text-right font-medium">
                      Duration
                    </th>
                    <th scope="col" className="px-4 py-3 text-right font-medium">
                      Views
                    </th>
                    <th scope="col" className="px-4 py-3 text-right font-medium">
                      Likes
                    </th>
                    <th scope="col" className="px-4 py-3 text-right font-medium">
                      Comments
                    </th>
                    <th scope="col" className="px-5 py-3 text-right font-medium">
                      Engagement
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {topVideos.map((video) => (
                    <tr
                      key={video.youtubeVideoId}
                      className="align-middle transition hover:bg-surface-hover/50"
                    >
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <VideoThumbnail
                            video={video}
                            className="h-10 w-[72px] rounded-lg border border-border"
                          />
                          <div className="min-w-0">
                            <a
                              href={`https://www.youtube.com/watch?v=${video.youtubeVideoId}`}
                              target="_blank"
                              rel="noreferrer noopener"
                              className="line-clamp-2 max-w-xs text-sm font-medium text-text transition hover:text-primary"
                            >
                              {video.title}
                            </a>
                            <p className="mt-0.5 font-mono text-[10px] text-text-subtle">
                              {video.youtubeVideoId}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-text-muted">
                        {formatDateUTC(new Date(video.publishedAt))}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right text-xs text-text-muted">
                        {formatDuration(video.durationSeconds)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right text-sm font-medium text-text">
                        {formatCount(video.viewCount)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right text-xs text-text-muted">
                        {formatCount(video.likeCount)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right text-xs text-text-muted">
                        {formatCount(video.commentCount)}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 text-right text-xs text-text-muted">
                        {formatPercent(video.engagementRate, 2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
        <p className="text-[11px] text-text-subtle">
          Engagement is (likes + comments) divided by views. Values come from stored YouTube Data
          API records and update on each sync.
        </p>
      </section>

      <section aria-labelledby="recent-videos-heading" className="space-y-3">
        <SectionHeading
          id="recent-videos-heading"
          title="Recent Videos"
          subtitle="Latest uploads found in the channel uploads playlist"
        />

        {recentVideos.length === 0 ? (
          <div className="rounded-2xl border border-border bg-surface px-5 py-8 text-center text-sm text-text-muted">
            No recent videos are available yet.
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {recentVideos.map((video) => (
              <a
                key={video.youtubeVideoId}
                href={`https://www.youtube.com/watch?v=${video.youtubeVideoId}`}
                target="_blank"
                rel="noreferrer noopener"
                className="group overflow-hidden rounded-2xl border border-border bg-surface transition hover:border-border-strong"
              >
                <VideoThumbnail video={video} className="aspect-video w-full" />
                <div className="p-4">
                  <p className="line-clamp-2 text-sm font-medium leading-5 text-text transition group-hover:text-primary">
                    {video.title}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-text-subtle">
                    <span>{formatDateUTC(new Date(video.publishedAt))}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatCount(video.viewCount)} views</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatDuration(video.durationSeconds)}</span>
                  </div>
                </div>
              </a>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}