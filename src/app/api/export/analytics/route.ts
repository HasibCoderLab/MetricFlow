import { jsonError } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { buildCsv, createCsvResponse, slugifyFilenamePart } from "@/lib/csv";
import { getDashboardChannel } from "@/lib/youtube/data";
import { getAllStoredAnalytics } from "@/lib/youtube/analytics";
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

  const points = await getAllStoredAnalytics(channel.id);

  if (points.length === 0) {
    return jsonError(404, "No analytics data is stored yet. Run a sync first.", {
      code: "no_analytics",
    });
  }

  const rows: Array<Array<string | number>> = [
    [
      "date",
      "views",
      "estimated_minutes_watched",
      "average_view_duration_seconds",
      "average_view_percentage",
      "subscribers_gained",
      "subscribers_lost",
      "net_subscribers",
      "likes",
      "comments",
      "shares",
    ],
    ...points.map((point) => [
      point.date,
      point.views,
      point.estimatedMinutesWatched,
      point.averageViewDuration,
      point.averageViewPercentage,
      point.subscribersGained,
      point.subscribersLost,
      point.subscribersGained - point.subscribersLost,
      point.likes,
      point.comments,
      point.shares,
    ]),
  ];

  const filename = `metricflow-analytics-${slugifyFilenamePart(channel.title)}-${toDateOnlyString(getTodayUtcDateOnly())}.csv`;

  return createCsvResponse(filename, buildCsv(rows));
}
