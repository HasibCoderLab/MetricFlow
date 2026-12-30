import { jsonError } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { buildCsv, createCsvResponse, slugifyFilenamePart } from "@/lib/csv";
import { getDashboardChannel } from "@/lib/youtube/data";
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

  const rows: Array<Array<string | number | boolean | null>> = [
    [
      "channel_id",
      "channel_title",
      "handle",
      "description",
      "country",
      "channel_created_at",
      "subscriber_count",
      "subscriber_count_hidden",
      "lifetime_views",
      "lifetime_videos",
      "uploads_playlist_id",
      "last_synced_at",
      "analytics_last_fetched_at",
    ],
    [
      channel.youtubeChannelId,
      channel.title,
      channel.customUrl,
      channel.description,
      channel.country,
      channel.publishedAt,
      channel.subscriberCount,
      channel.hiddenSubscriberCount,
      channel.viewCount,
      channel.videoCount,
      channel.uploadsPlaylistId,
      channel.lastSyncedAt,
      channel.analyticsSyncedAt,
    ],
  ];

  const filename = `metricflow-channel-${slugifyFilenamePart(channel.title)}-${toDateOnlyString(getTodayUtcDateOnly())}.csv`;

  return createCsvResponse(filename, buildCsv(rows));
}
