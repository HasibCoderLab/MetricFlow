import { jsonError } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { buildCsv, createCsvResponse, slugifyFilenamePart } from "@/lib/csv";
import { getDashboardChannel } from "@/lib/youtube/data";
import { getAnalyticsForRange } from "@/lib/youtube/analytics";
import { resolveAnalyticsRange } from "@/lib/youtube/range";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;

export async function GET(request: Request): Promise<Response> {
  const user = await getCurrentUser();

  if (!user) {
    return jsonError(401, "Sign in to export data.", { code: "unauthenticated" });
  }

  const { searchParams } = new URL(request.url);
  const resolution = resolveAnalyticsRange({
    range: searchParams.get("range"),
    from: searchParams.get("from"),
    to: searchParams.get("to"),
  });

  if (!resolution.ok) {
    return jsonError(400, resolution.error, { code: "invalid_range" });
  }

  const channel = await getDashboardChannel(user.id);

  if (!channel) {
    return jsonError(404, "No YouTube channel is connected yet. Run a sync first.", {
      code: "no_channel",
    });
  }

  let report;

  try {
    report = await getAnalyticsForRange(user.id, resolution.range);
  } catch (error) {
    console.error(
      "Report export failed.",
      error instanceof Error ? error.name : "UnknownError",
    );

    return jsonError(500, "Report export failed unexpectedly.", { code: "export_failed" });
  }

  if (report.error && report.points.length === 0) {
    const status =
      report.error.code === "no_channel"
        ? 404
        : ["reauth_required", "not_connected", "missing_scope", "unauthorized"].includes(
              report.error.code,
            )
          ? 401
          : 502;

    return jsonError(status, report.error.message, { code: report.error.code });
  }

  if (report.points.length === 0) {
    return jsonError(
      404,
      "No analytics data is available for the selected date range. Run a sync first.",
      { code: "no_analytics" },
    );
  }

  const summary = report.summary;

  const rows: Array<Array<string | number | null>> = [
    [
      "date",
      "views",
      "estimated_minutes_watched",
      "average_view_duration_seconds",
      "average_view_percentage",
      "subscribers_gained",
      "subscribers_lost",
      "likes",
      "comments",
      "shares",
    ],
    ...report.points.map((point) => [
      point.date,
      point.views,
      point.estimatedMinutesWatched,
      point.averageViewDuration,
      point.averageViewPercentage,
      point.subscribersGained,
      point.subscribersLost,
      point.likes,
      point.comments,
      point.shares,
    ]),
    [
      "TOTAL",
      summary?.views ?? null,
      summary?.estimatedMinutesWatched ?? null,
      summary?.averageViewDuration === null || summary === null
        ? null
        : Number(summary.averageViewDuration.toFixed(2)),
      summary?.averageViewPercentage === null || summary === null
        ? null
        : Number(summary.averageViewPercentage.toFixed(4)),
      summary?.subscribersGained ?? null,
      summary?.subscribersLost ?? null,
      summary?.likes ?? null,
      summary?.comments ?? null,
      summary?.shares ?? null,
    ],
  ];

  const filename = `metricflow-report-${slugifyFilenamePart(channel.title)}-${resolution.range.startDate}_${resolution.range.endDate}.csv`;

  return createCsvResponse(filename, buildCsv(rows));
}
