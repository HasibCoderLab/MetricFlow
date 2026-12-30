import "server-only";

import { z } from "zod";

import { parseIsoDurationToSeconds } from "./dates";

const YOUTUBE_DATA_API_BASE = "https://www.googleapis.com/youtube/v3";
const YOUTUBE_ANALYTICS_API_BASE = "https://youtubeanalytics.googleapis.com/v2";
const REQUEST_TIMEOUT_MS = 15_000;
const MAX_RETRIES = 2;
const RETRY_DELAYS_MS = [500, 1_500];

export type YouTubeErrorCode =
  | "quota_exceeded"
  | "unauthorized"
  | "forbidden"
  | "not_found"
  | "rate_limited"
  | "invalid_request"
  | "unavailable"
  | "invalid_response"
  | "network_error"
  | "http_error";

export class YouTubeApiError extends Error {
  code: YouTubeErrorCode;
  status: number | null;
  reason: string | null;

  constructor(input: {
    code: YouTubeErrorCode;
    message: string;
    status?: number | null;
    reason?: string | null;
  }) {
    super(input.message);
    this.name = "YouTubeApiError";
    this.code = input.code;
    this.status = input.status ?? null;
    this.reason = input.reason ?? null;
  }
}

type MappedError = {
  code: YouTubeErrorCode;
  message: string;
  retryable: boolean;
};

const apiErrorSchema = z.object({
  error: z.object({
    code: z.number().optional(),
    message: z.string().optional(),
    status: z.string().optional(),
    errors: z
      .array(
        z.object({
          reason: z.string().optional(),
          message: z.string().optional(),
        }),
      )
      .optional(),
  }),
});

const thumbnailSchema = z.object({ url: z.string().min(1) });
const thumbnailsSchema = z.record(z.string(), thumbnailSchema);

const channelSchema = z.object({
  id: z.string().min(1),
  snippet: z.object({
    title: z.string(),
    description: z.string().optional(),
    customUrl: z.string().optional(),
    publishedAt: z.string().optional(),
    country: z.string().optional(),
    thumbnails: thumbnailsSchema.optional(),
  }),
  contentDetails: z
    .object({
      relatedPlaylists: z
        .object({
          uploads: z.string().optional(),
        })
        .optional(),
    })
    .optional(),
  statistics: z
    .object({
      viewCount: z.string().optional(),
      subscriberCount: z.string().optional(),
      hiddenSubscriberCount: z.boolean().optional(),
      videoCount: z.string().optional(),
    })
    .optional(),
});

const channelListSchema = z.object({
  items: z.array(channelSchema).optional(),
});

const playlistItemsSchema = z.object({
  nextPageToken: z.string().optional(),
  items: z
    .array(
      z.object({
        contentDetails: z.object({
          videoId: z.string().optional(),
        }),
      }),
    )
    .optional(),
});

const videoSchema = z.object({
  id: z.string().min(1),
  snippet: z.object({
    title: z.string(),
    description: z.string().optional(),
    publishedAt: z.string().optional(),
    thumbnails: thumbnailsSchema.optional(),
  }),
  contentDetails: z
    .object({
      duration: z.string().optional(),
    })
    .optional(),
  statistics: z
    .object({
      viewCount: z.string().optional(),
      likeCount: z.string().optional(),
      commentCount: z.string().optional(),
    })
    .optional(),
});

const videoListSchema = z.object({
  items: z.array(videoSchema).optional(),
});

const analyticsReportSchema = z.object({
  columnHeaders: z
    .array(
      z.object({
        name: z.string(),
        columnType: z.string().optional(),
        dataType: z.string().optional(),
      }),
    )
    .optional(),
  rows: z.array(z.array(z.union([z.string(), z.number()]))).optional(),
});

export type YouTubeChannelData = {
  youtubeChannelId: string;
  title: string;
  description: string;
  customUrl: string | null;
  thumbnailUrl: string | null;
  country: string | null;
  subscriberCount: bigint | null;
  hiddenSubscriberCount: boolean;
  viewCount: bigint | null;
  videoCount: number | null;
  publishedAt: Date | null;
  uploadsPlaylistId: string | null;
};

export type YouTubeVideoData = {
  youtubeVideoId: string;
  title: string;
  description: string;
  thumbnailUrl: string | null;
  publishedAt: Date;
  viewCount: bigint | null;
  likeCount: bigint | null;
  commentCount: bigint | null;
  durationSeconds: number | null;
  durationRaw: string | null;
};

export type YouTubeAnalyticsDay = {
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

const THUMBNAIL_PREFERENCE = ["maxres", "standard", "high", "medium", "default"];

function pickThumbnailUrl(
  thumbnails: Record<string, { url: string }> | undefined,
): string | null {
  if (!thumbnails) {
    return null;
  }

  for (const key of THUMBNAIL_PREFERENCE) {
    const candidate = thumbnails[key];

    if (candidate?.url) {
      return candidate.url;
    }
  }

  return Object.values(thumbnails)[0]?.url ?? null;
}

function parseDate(value: string | undefined): Date | null {
  if (!value) {
    return null;
  }

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? null : date;
}

function parseOptionalBigInt(value: string | undefined): bigint | null {
  if (!value || !/^\d+$/.test(value)) {
    return null;
  }

  try {
    return BigInt(value);
  } catch {
    return null;
  }
}

function parseOptionalInteger(value: string | undefined): number | null {
  if (!value || !/^\d+$/.test(value)) {
    return null;
  }

  const parsed = Number(value);

  return Number.isSafeInteger(parsed) ? parsed : null;
}

function mapHttpError(
  status: number,
  reason: string | null,
  apiMessage: string | null,
): MappedError {
  if (status === 401) {
    return {
      code: "unauthorized",
      message: "Google rejected the YouTube access token. Sign out and sign in again.",
      retryable: false,
    };
  }

  if (status === 403) {
    const normalizedReason = reason?.toLowerCase() ?? "";
    const normalizedMessage = apiMessage?.toLowerCase() ?? "";

    if (normalizedReason === "quotaexceeded" || normalizedMessage.includes("quota")) {
      return {
        code: "quota_exceeded",
        message:
          "YouTube API quota exceeded. Try again after the daily quota resets, or wait for the next scheduled sync.",
        retryable: false,
      };
    }

    if (
      normalizedReason === "ratelimitexceeded" ||
      normalizedReason === "userratelimitexceeded"
    ) {
      return {
        code: "rate_limited",
        message: "YouTube rate limit reached. Try again in a moment.",
        retryable: true,
      };
    }

    return {
      code: "forbidden",
      message:
        "YouTube denied access to this data. Sign out and sign in again to refresh permissions.",
      retryable: false,
    };
  }

  if (status === 404) {
    return {
      code: "not_found",
      message: "The requested YouTube resource was not found for this channel.",
      retryable: false,
    };
  }

  if (status === 429) {
    return {
      code: "rate_limited",
      message: "YouTube rate limit reached. Try again in a moment.",
      retryable: true,
    };
  }

  if (status === 400) {
    return {
      code: "invalid_request",
      message: "YouTube rejected the request parameters.",
      retryable: false,
    };
  }

  if (status >= 500) {
    return {
      code: "unavailable",
      message: "YouTube is temporarily unavailable. Try again in a moment.",
      retryable: true,
    };
  }

  return {
    code: "http_error",
    message: `YouTube API request failed with status ${status}.`,
    retryable: false,
  };
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

async function requestJson<T>(
  url: string,
  accessToken: string,
  schema: z.ZodType<T>,
): Promise<T> {
  let attempt = 0;

  while (true) {
    let response: Response;

    try {
      response = await fetch(url, {
        method: "GET",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        cache: "no-store",
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch {
      if (attempt < MAX_RETRIES) {
        await delay(RETRY_DELAYS_MS[attempt] ?? 1_500);
        attempt += 1;
        continue;
      }

      throw new YouTubeApiError({
        code: "network_error",
        message: "YouTube API request failed or timed out. Check the network and try again.",
      });
    }

    const payload: unknown = await response.json().catch(() => null);

    if (!response.ok) {
      const parsedError = apiErrorSchema.safeParse(payload);
      const reason = parsedError.success
        ? (parsedError.data.error.errors?.[0]?.reason ?? null)
        : null;
      const apiMessage = parsedError.success
        ? (parsedError.data.error.message ?? null)
        : null;
      const mapped = mapHttpError(response.status, reason, apiMessage);

      if (mapped.retryable && attempt < MAX_RETRIES) {
        await delay(RETRY_DELAYS_MS[attempt] ?? 1_500);
        attempt += 1;
        continue;
      }

      throw new YouTubeApiError({
        code: mapped.code,
        message: mapped.message,
        status: response.status,
        reason,
      });
    }

    const parsed = schema.safeParse(payload);

    if (!parsed.success) {
      throw new YouTubeApiError({
        code: "invalid_response",
        message: "YouTube returned an unexpected response shape.",
        status: response.status,
      });
    }

    return parsed.data;
  }
}

export async function fetchMyChannel(accessToken: string): Promise<YouTubeChannelData | null> {
  const url = new URL(`${YOUTUBE_DATA_API_BASE}/channels`);
  url.searchParams.set("part", "snippet,contentDetails,statistics");
  url.searchParams.set("mine", "true");

  const data = await requestJson(url.toString(), accessToken, channelListSchema);
  const item = data.items?.[0];

  if (!item) {
    return null;
  }

  const hiddenSubscriberCount = item.statistics?.hiddenSubscriberCount === true;
  const subscriberCount = hiddenSubscriberCount
    ? null
    : parseOptionalBigInt(item.statistics?.subscriberCount);

  return {
    youtubeChannelId: item.id,
    title: item.snippet.title,
    description: item.snippet.description ?? "",
    customUrl: item.snippet.customUrl ?? null,
    thumbnailUrl: pickThumbnailUrl(item.snippet.thumbnails),
    country: item.snippet.country ?? null,
    subscriberCount,
    hiddenSubscriberCount,
    viewCount: parseOptionalBigInt(item.statistics?.viewCount),
    videoCount: parseOptionalInteger(item.statistics?.videoCount),
    publishedAt: parseDate(item.snippet.publishedAt),
    uploadsPlaylistId: item.contentDetails?.relatedPlaylists?.uploads ?? null,
  };
}

export async function fetchUploadsPlaylistPage(
  accessToken: string,
  playlistId: string,
  pageToken?: string,
): Promise<{ videoIds: string[]; nextPageToken: string | null }> {
  const url = new URL(`${YOUTUBE_DATA_API_BASE}/playlistItems`);
  url.searchParams.set("part", "contentDetails");
  url.searchParams.set("playlistId", playlistId);
  url.searchParams.set("maxResults", "50");

  if (pageToken) {
    url.searchParams.set("pageToken", pageToken);
  }

  const data = await requestJson(url.toString(), accessToken, playlistItemsSchema);

  const videoIds = (data.items ?? [])
    .map((item) => item.contentDetails.videoId)
    .filter((videoId): videoId is string => Boolean(videoId));

  return {
    videoIds,
    nextPageToken: data.nextPageToken ?? null,
  };
}

export async function fetchVideosByIds(
  accessToken: string,
  videoIds: string[],
): Promise<YouTubeVideoData[]> {
  if (videoIds.length === 0) {
    return [];
  }

  const url = new URL(`${YOUTUBE_DATA_API_BASE}/videos`);
  url.searchParams.set("part", "snippet,contentDetails,statistics");
  url.searchParams.set("id", videoIds.join(","));
  url.searchParams.set("maxResults", "50");

  const data = await requestJson(url.toString(), accessToken, videoListSchema);

  const videos: YouTubeVideoData[] = [];

  for (const item of data.items ?? []) {
    const publishedAt = parseDate(item.snippet.publishedAt);

    if (!publishedAt) {
      continue;
    }

    const durationRaw = item.contentDetails?.duration ?? null;

    videos.push({
      youtubeVideoId: item.id,
      title: item.snippet.title,
      description: item.snippet.description ?? "",
      thumbnailUrl: pickThumbnailUrl(item.snippet.thumbnails),
      publishedAt,
      viewCount: parseOptionalBigInt(item.statistics?.viewCount),
      likeCount: parseOptionalBigInt(item.statistics?.likeCount),
      commentCount: parseOptionalBigInt(item.statistics?.commentCount),
      durationSeconds: parseIsoDurationToSeconds(durationRaw),
      durationRaw,
    });
  }

  return videos;
}

const ANALYTICS_METRICS = [
  "views",
  "estimatedMinutesWatched",
  "averageViewDuration",
  "averageViewPercentage",
  "subscribersGained",
  "subscribersLost",
  "likes",
  "comments",
  "shares",
] as const;

/**
 * Fetches a daily channel analytics report.
 *
 * Both hyphenated and camelCase date parameter names are sent. Google's public
 * API reads the hyphenated names; some API gateways expect camelCase and reject
 * the hyphenated form. Each side ignores the parameter names it does not know.
 */
export async function fetchAnalyticsDaily(
  accessToken: string,
  channelId: string,
  startDate: string,
  endDate: string,
): Promise<YouTubeAnalyticsDay[]> {
  const url = new URL(`${YOUTUBE_ANALYTICS_API_BASE}/reports`);
  url.searchParams.set("ids", `channel==${channelId}`);
  url.searchParams.set("start-date", startDate);
  url.searchParams.set("end-date", endDate);
  url.searchParams.set("startDate", startDate);
  url.searchParams.set("endDate", endDate);
  url.searchParams.set("metrics", ANALYTICS_METRICS.join(","));
  url.searchParams.set("dimensions", "day");
  url.searchParams.set("sort", "day");

  const data = await requestJson(url.toString(), accessToken, analyticsReportSchema);
  const headers = (data.columnHeaders ?? []).map((header) => header.name);

  if (!headers.includes("day")) {
    if ((data.rows?.length ?? 0) === 0) {
      return [];
    }

    throw new YouTubeApiError({
      code: "invalid_response",
      message: "YouTube Analytics returned a report without a day column.",
    });
  }

  const columnIndex = new Map<string, number>();
  headers.forEach((name, index) => columnIndex.set(name, index));

  const dayIndex = columnIndex.get("day") as number;
  const days: YouTubeAnalyticsDay[] = [];

  for (const row of data.rows ?? []) {
    const rawDate = row[dayIndex];

    if (typeof rawDate !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(rawDate)) {
      continue;
    }

    const metric = (name: (typeof ANALYTICS_METRICS)[number]): number => {
      const index = columnIndex.get(name);

      if (index === undefined) {
        return 0;
      }

      const value = Number(row[index]);

      return Number.isFinite(value) ? value : 0;
    };

    days.push({
      date: rawDate,
      views: metric("views"),
      estimatedMinutesWatched: metric("estimatedMinutesWatched"),
      averageViewDuration: metric("averageViewDuration"),
      averageViewPercentage: metric("averageViewPercentage"),
      subscribersGained: metric("subscribersGained"),
      subscribersLost: metric("subscribersLost"),
      likes: metric("likes"),
      comments: metric("comments"),
      shares: metric("shares"),
    });
  }

  return days;
}
