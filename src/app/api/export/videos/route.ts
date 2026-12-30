import { jsonError } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { buildCsv, createCsvResponse, slugifyFilenamePart } from "@/lib/csv";
import { getAllVideos, getDashboardChannel } from "@/lib/youtube/data";
import { getTodayUtcDateOnly, toDateOnlyString } from "@/lib/youtube/dates";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(): Promise<Response> {
  const user = await getCurrentUser();

  if (!user) {
    return jsonError(401, "Sign in to export data.", { code: "unauthenticated" });
  }

  const channel = await getDashboardChannel(user.id);

  if (!channel) {
    return jsonError(404, "No YouTube channel is connected yet. Run a sync first.", {
      code: "no_channel",
    });
  }

  const videos = await getAllVideos(channel.id);

  if (videos.length === 0) {
    return jsonError(404, "No videos are stored yet. Run a sync first.", {
      code: "no_videos",
    });
  }

  const rows: Array<Array<string | number | null>> = [
    [
      "video_id",
      "title",
      "published_at",
      "duration_seconds",
      "views",
      "likes",
      "comments",
      "engagement_rate_percent",
      "url",
    ],
    ...videos.map((video) => [
      video.youtubeVideoId,
      video.title,
      video.publishedAt,
      video.durationSeconds,
      video.viewCount,
      video.likeCount,
      video.commentCount,
      video.engagementRate === null ? null : Number(video.engagementRate.toFixed(2)),
      `https://www.youtube.com/watch?v=${video.youtubeVideoId}`,
    ]),
  ];

  const filename = `metricflow-videos-${slugifyFilenamePart(channel.title)}-${toDateOnlyString(getTodayUtcDateOnly())}.csv`;

  return createCsvResponse(filename, buildCsv(rows));
}
