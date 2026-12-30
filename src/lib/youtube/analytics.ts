import "server-only";

import { randomUUID } from "node:crypto";

import { GoogleAccessError, getValidGoogleAccessToken } from "@/lib/google-credentials";
import { getPrisma } from "@/lib/prisma";

import { fetchAnalyticsDaily, YouTubeApiError, type YouTubeAnalyticsDay } from "./client";
import { addUtcDays, getTodayUtcDateOnly, toDateOnlyString } from "./dates";
import type { AnalyticsRange } from "./range";

export type DailyAnalyticsPoint = {
  date: string;
  views: number;
  estimatedMinutesWatched: number;
  averageViewDuration: number;
  averageViewPercentage: number;
  subscribersGained: number;
  subscribersLost: number;
  likes: number;
  comments: number;
  shares: number;
};

export type AnalyticsSummary = {
  daysWithData: number;
  views: number;
  estimatedMinutesWatched: number;
  averageViewDuration: number | null;
  averageViewPercentage: number | null;
  subscribersGained: number;
  subscribersLost: number;
  subscribersNet: number;
  likes: number;
  comments: number;
  shares: number;
};

export type AnalyticsError = {
  code: string;
  message: string;
};

export type AnalyticsReport = {
  range: AnalyticsRange;
  points: DailyAnalyticsPoint[];
  summary: AnalyticsSummary | null;
  latestStoredDate: string | null;
  liveFetched: boolean;
  notice: string | null;
  error: AnalyticsError | null;
};

const ANALYTICS_SYNC_WINDOW_DAYS = 365;

function toNumber(value: number | bigint | null | undefined): number {
  if (value === null || value === undefined) {
    return 0;
  }

  return typeof value === "bigint" ? Number(value) : value;
}

function mapDailyRecord(record: {
  date: Date;
  views: bigint;
  estimatedMinutesWatched: number;
  averageViewDuration: number;
  averageViewPercentage: number;
  subscribersGained: number;
  subscribersLost: number;
  likes: bigint;
  comments: bigint;
  shares: bigint;
}): DailyAnalyticsPoint {
  return {
    date: toDateOnlyString(record.date),
    views: toNumber(record.views),
    estimatedMinutesWatched: record.estimatedMinutesWatched,
    averageViewDuration: record.averageViewDuration,
    averageViewPercentage: record.averageViewPercentage,
    subscribersGained: record.subscribersGained,
    subscribersLost: record.subscribersLost,
    likes: toNumber(record.likes),
    comments: toNumber(record.comments),
    shares: toNumber(record.shares),
  };
}

export function mapAnalyticsDay(day: YouTubeAnalyticsDay): DailyAnalyticsPoint {
  return {
    date: day.date,
    views: Math.max(0, Math.round(day.views)),
    estimatedMinutesWatched: Math.max(0, day.estimatedMinutesWatched),
    averageViewDuration: Math.max(0, day.averageViewDuration),
    averageViewPercentage: Math.max(0, day.averageViewPercentage),
    subscribersGained: Math.max(0, Math.round(day.subscribersGained)),
    subscribersLost: Math.max(0, Math.round(day.subscribersLost)),
    likes: Math.max(0, Math.round(day.likes)),
    comments: Math.max(0, Math.round(day.comments)),
    shares: Math.max(0, Math.round(day.shares)),
  };
}

/**
 * Computes range totals from daily rows.
 *
 * Additive metrics are summed. Average view duration is total watch time
 * divided by total views. Average view percentage is total watch time divided
 * by total potential watch time, where daily potential watch time is derived
 * from the daily watch time and daily average view percentage. Values are
 * null when they cannot be derived from real data.
 */
export function aggregateAnalytics(points: DailyAnalyticsPoint[]): AnalyticsSummary | null {
  if (points.length === 0) {
    return null;
  }

  let views = 0;
  let estimatedMinutesWatched = 0;
  let subscribersGained = 0;
  let subscribersLost = 0;
  let likes = 0;
  let comments = 0;
  let shares = 0;
  let watchSeconds = 0;
  let potentialSeconds = 0;

  for (const point of points) {
    views += point.views;
    estimatedMinutesWatched += point.estimatedMinutesWatched;
    subscribersGained += point.subscribersGained;
    subscribersLost += point.subscribersLost;
    likes += point.likes;
    comments += point.comments;
    shares += point.shares;

    const dailyWatchSeconds = point.estimatedMinutesWatched * 60;
    watchSeconds += dailyWatchSeconds;

    if (point.averageViewPercentage > 0) {
      potentialSeconds += dailyWatchSeconds / (point.averageViewPercentage / 100);
    }
  }

  return {
    daysWithData: points.length,
    views,
    estimatedMinutesWatched,
    averageViewDuration: views > 0 ? watchSeconds / views : null,
    averageViewPercentage: potentialSeconds > 0 ? (watchSeconds / potentialSeconds) * 100 : null,
    subscribersGained,
    subscribersLost,
    subscribersNet: subscribersGained - subscribersLost,
    likes,
    comments,
    shares,
  };
}

/**
 * Bulk upserts daily analytics rows. Uses one parameterized statement per chunk
 * to keep the number of database round trips low.
 */
export async function upsertAnalyticsDays(
  channelId: string,
  days: DailyAnalyticsPoint[],
): Promise<number> {
  if (days.length === 0) {
    return 0;
  }

  const prisma = getPrisma();
  const nowIso = new Date().toISOString();
  const CHUNK_SIZE = 90;
  const COLUMN_COUNT = 14;
  let updated = 0;

  for (let offset = 0; offset < days.length; offset += CHUNK_SIZE) {
    const chunk = days.slice(offset, offset + CHUNK_SIZE);
    const values: Array<string | number | null> = [];
    const tuples: string[] = [];

    chunk.forEach((day, index) => {
      const base = index * COLUMN_COUNT;
      const placeholders = [
        `$${base + 1}`,
        `$${base + 2}`,
        `$${base + 3}::date`,
        `$${base + 4}::bigint`,
        `$${base + 5}::double precision`,
        `$${base + 6}::double precision`,
        `$${base + 7}::double precision`,
        `$${base + 8}::integer`,
        `$${base + 9}::integer`,
        `$${base + 10}::bigint`,
        `$${base + 11}::bigint`,
        `$${base + 12}::bigint`,
        `$${base + 13}::timestamp`,
        `$${base + 14}::timestamp`,
      ];

      tuples.push(`(${placeholders.join(", ")})`);
      values.push(
        randomUUID(),
        channelId,
        day.date,
        day.views,
        day.estimatedMinutesWatched,
        day.averageViewDuration,
        day.averageViewPercentage,
        day.subscribersGained,
        day.subscribersLost,
        day.likes,
        day.comments,
        day.shares,
        nowIso,
        nowIso,
      );
    });

    const sql = `
      INSERT INTO "YouTubeAnalyticsDaily" (
        "id", "channelId", "date", "views", "estimatedMinutesWatched",
        "averageViewDuration", "averageViewPercentage", "subscribersGained",
        "subscribersLost", "likes", "comments", "shares", "fetchedAt", "updatedAt"
      ) VALUES ${tuples.join(", ")}
      ON CONFLICT ("channelId", "date") DO UPDATE SET
        "views" = EXCLUDED."views",
        "estimatedMinutesWatched" = EXCLUDED."estimatedMinutesWatched",
        "averageViewDuration" = EXCLUDED."averageViewDuration",
        "averageViewPercentage" = EXCLUDED."averageViewPercentage",
        "subscribersGained" = EXCLUDED."subscribersGained",
        "subscribersLost" = EXCLUDED."subscribersLost",
        "likes" = EXCLUDED."likes",
        "comments" = EXCLUDED."comments",
        "shares" = EXCLUDED."shares",
        "fetchedAt" = EXCLUDED."fetchedAt",
        "updatedAt" = EXCLUDED."updatedAt"
    `;

    await prisma.$executeRawUnsafe(sql, ...values);
    updated += chunk.length;
  }

  return updated;
}

export async function getStoredAnalytics(
  channelId: string,
  start: Date,
  end: Date,
): Promise<DailyAnalyticsPoint[]> {
  const rows = await getPrisma().youTubeAnalyticsDaily.findMany({
    where: {
      channelId,
      date: { gte: start, lte: end },
    },
    orderBy: { date: "asc" },
    select: {
      date: true,
      views: true,
      estimatedMinutesWatched: true,
      averageViewDuration: true,
      averageViewPercentage: true,
      subscribersGained: true,
      subscribersLost: true,
      likes: true,
      comments: true,
      shares: true,
    },
  });

  return rows.map(mapDailyRecord);
}

export async function getAllStoredAnalytics(
  channelId: string,
): Promise<DailyAnalyticsPoint[]> {
  const rows = await getPrisma().youTubeAnalyticsDaily.findMany({
    where: { channelId },
    orderBy: { date: "asc" },
    select: {
      date: true,
      views: true,
      estimatedMinutesWatched: true,
      averageViewDuration: true,
      averageViewPercentage: true,
      subscribersGained: true,
      subscribersLost: true,
      likes: true,
      comments: true,
      shares: true,
    },
  });

  return rows.map(mapDailyRecord);
}

export async function getLatestStoredAnalyticsDate(
  channelId: string,
): Promise<string | null> {
  const latest = await getPrisma().youTubeAnalyticsDaily.findFirst({
    where: { channelId },
    orderBy: { date: "desc" },
    select: { date: true },
  });

  return latest ? toDateOnlyString(latest.date) : null;
}

/**
 * Fetches a daily analytics report from the YouTube Analytics API and stores it.
 */
export async function syncAnalyticsWindow(input: {
  accessToken: string;
  channelId: string;
  youtubeChannelId: string;
  startDate: string;
  endDate: string;
}): Promise<number> {
  const days = await fetchAnalyticsDaily(
    input.accessToken,
    input.youtubeChannelId,
    input.startDate,
    input.endDate,
  );

  const points = days.map(mapAnalyticsDay);

  return upsertAnalyticsDays(input.channelId, points);
}

export function getDefaultAnalyticsSyncWindow(now: Date = new Date()): {
  startDate: string;
  endDate: string;
} {
  const end = getTodayUtcDateOnly(now);
  const start = addUtcDays(end, -(ANALYTICS_SYNC_WINDOW_DAYS - 1));

  return {
    startDate: toDateOnlyString(start),
    endDate: toDateOnlyString(end),
  };
}

function errorToAnalyticsError(error: unknown): AnalyticsError {
  if (error instanceof GoogleAccessError) {
    return { code: error.code, message: error.message };
  }

  if (error instanceof YouTubeApiError) {
    return { code: error.code, message: error.message };
  }

  return {
    code: "analytics_error",
    message: "Analytics could not be loaded. Try again later.",
  };
}

/**
 * Returns analytics for the selected range.
 *
 * Preset ranges read stored daily rows collected by sync. Custom ranges ask
 * the YouTube Analytics API for fresh data for the selected dates and store the
 * returned rows in the database.
 */
export async function getAnalyticsForRange(
  userId: string,
  range: AnalyticsRange,
): Promise<AnalyticsReport> {
  const prisma = getPrisma();
  const channel = await prisma.youTubeChannel.findFirst({
    where: { userId },
    select: { id: true, youtubeChannelId: true },
  });

  if (!channel) {
    return {
      range,
      points: [],
      summary: null,
      latestStoredDate: null,
      liveFetched: false,
      notice: null,
      error: {
        code: "no_channel",
        message: "No YouTube channel is connected yet. Run a sync to discover your channel.",
      },
    };
  }

  let error: AnalyticsError | null = null;
  let notice: string | null = null;
  let liveFetched = false;

  if (range.isCustom) {
    try {
      const access = await getValidGoogleAccessToken(userId);

      await syncAnalyticsWindow({
        accessToken: access.accessToken,
        channelId: channel.id,
        youtubeChannelId: channel.youtubeChannelId,
        startDate: range.startDate,
        endDate: range.endDate,
      });

      await prisma.youTubeChannel.update({
        where: { id: channel.id },
        data: { analyticsSyncedAt: new Date() },
      });

      liveFetched = true;
    } catch (caught) {
      error = errorToAnalyticsError(caught);

      if (!(caught instanceof GoogleAccessError) && !(caught instanceof YouTubeApiError)) {
        console.error(
          "Custom range analytics request failed.",
          caught instanceof Error ? caught.name : "UnknownError",
        );
      }
    }
  }

  const [points, latestStoredDate] = await Promise.all([
    getStoredAnalytics(channel.id, range.start, range.end),
    getLatestStoredAnalyticsDate(channel.id),
  ]);

  if (error && points.length > 0) {
    notice = `Live refresh failed (${error.message}) Stored data is shown instead.`;
  }

  if (error && points.length === 0) {
    return {
      range,
      points,
      summary: null,
      latestStoredDate,
      liveFetched,
      notice: null,
      error,
    };
  }

  return {
    range,
    points,
    summary: aggregateAnalytics(points),
    latestStoredDate,
    liveFetched,
    notice,
    error: null,
  };
}
