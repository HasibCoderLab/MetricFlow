import "server-only";

import { randomUUID } from "node:crypto";

import { GoogleAccessError, getValidGoogleAccessToken } from "@/lib/google-credentials";
import { getPrisma } from "@/lib/prisma";

import {
  getDefaultAnalyticsSyncWindow,
  syncAnalyticsWindow,
} from "./analytics";
import {
  fetchMyChannel,
  fetchUploadsPlaylistPage,
  fetchVideosByIds,
  YouTubeApiError,
  type YouTubeChannelData,
  type YouTubeVideoData,
} from "./client";

const SYNC_LOCK_STALE_MS = 15 * 60 * 1000;
const MAX_PLAYLIST_PAGES = 25;
const VIDEO_BATCH_SIZE = 50;

export type SyncTrigger = "manual" | "cron";
export type SyncStatus = "success" | "partial" | "failed";

export type SyncResult = {
  ok: boolean;
  status: SyncStatus;
  syncId: string | null;
  message: string;
  errorCode: string | null;
  channel: { youtubeChannelId: string; title: string } | null;
  counts: {
    videosFound: number;
    videosCreated: number;
    videosUpdated: number;
    analyticsDaysUpdated: number;
    recordsUpdated: number;
  };
  startedAt: string;
  completedAt: string;
  durationMs: number;
};

class SyncFailure extends Error {
  code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "SyncFailure";
    this.code = code;
  }
}

type ClassifiedError = {
  code: string;
  message: string;
  needsReauth: boolean;
};

function classifyError(error: unknown): ClassifiedError {
  if (error instanceof SyncFailure) {
    return { code: error.code, message: error.message, needsReauth: false };
  }

  if (error instanceof GoogleAccessError) {
    return {
      code: error.code,
      message: error.message,
      needsReauth: error.code === "reauth_required" || error.code === "missing_scope",
    };
  }

  if (error instanceof YouTubeApiError) {
    return {
      code: error.code,
      message: error.message,
      needsReauth: error.code === "unauthorized",
    };
  }

  return {
    code: "sync_failed",
    message: "Sync failed unexpectedly. Try again later.",
    needsReauth: false,
  };
}

async function acquireSyncLock(userId: string): Promise<string | null> {
  const prisma = getPrisma();
  const lockToken = randomUUID();
  const now = new Date();
  const staleBefore = new Date(now.getTime() - SYNC_LOCK_STALE_MS);

  await prisma.youTubeAccountConnection.upsert({
    where: { userId },
    create: { userId },
    update: {},
  });

  const result = await prisma.youTubeAccountConnection.updateMany({
    where: {
      userId,
      OR: [{ syncLockedAt: null }, { syncLockedAt: { lt: staleBefore } }],
    },
    data: {
      syncLockedAt: now,
      syncLockToken: lockToken,
    },
  });

  return result.count === 1 ? lockToken : null;
}

async function releaseSyncLock(userId: string, lockToken: string): Promise<void> {
  try {
    await getPrisma().youTubeAccountConnection.updateMany({
      where: { userId, syncLockToken: lockToken },
      data: { syncLockedAt: null, syncLockToken: null },
    });
  } catch (error) {
    console.error(
      "Unable to release YouTube sync lock.",
      error instanceof Error ? error.name : "UnknownError",
    );
  }
}

async function fetchVideoIds(
  accessToken: string,
  uploadsPlaylistId: string,
): Promise<{ videoIds: string[]; truncated: boolean }> {
  const videoIds: string[] = [];
  const seen = new Set<string>();
  let pageToken: string | undefined;
  let pages = 0;
  let truncated = false;

  while (true) {
    const page = await fetchUploadsPlaylistPage(accessToken, uploadsPlaylistId, pageToken);

    for (const videoId of page.videoIds) {
      if (!seen.has(videoId)) {
        seen.add(videoId);
        videoIds.push(videoId);
      }
    }

    pages += 1;

    if (!page.nextPageToken) {
      break;
    }

    if (pages >= MAX_PLAYLIST_PAGES) {
      truncated = true;
      break;
    }

    pageToken = page.nextPageToken;
  }

  return { videoIds, truncated };
}

function mapChannelFields(data: YouTubeChannelData) {
  return {
    youtubeChannelId: data.youtubeChannelId,
    title: data.title,
    description: data.description,
    customUrl: data.customUrl,
    thumbnailUrl: data.thumbnailUrl,
    country: data.country,
    subscriberCount: data.subscriberCount,
    hiddenSubscriberCount: data.hiddenSubscriberCount,
    viewCount: data.viewCount,
    videoCount: data.videoCount,
    publishedAt: data.publishedAt,
    uploadsPlaylistId: data.uploadsPlaylistId,
  };
}

async function bulkUpsertVideos(channelId: string, videos: YouTubeVideoData[]): Promise<void> {
  if (videos.length === 0) {
    return;
  }

  const prisma = getPrisma();
  const nowIso = new Date().toISOString();
  const COLUMN_COUNT = 14;
  const CHUNK_SIZE = 100;

  for (let offset = 0; offset < videos.length; offset += CHUNK_SIZE) {
    const chunk = videos.slice(offset, offset + CHUNK_SIZE);
    const values: Array<string | number | null> = [];
    const tuples: string[] = [];

    chunk.forEach((video, index) => {
      const base = index * COLUMN_COUNT;
      const placeholders = [
        `$${base + 1}`,
        `$${base + 2}`,
        `$${base + 3}`,
        `$${base + 4}`,
        `$${base + 5}`,
        `$${base + 6}`,
        `$${base + 7}::timestamp`,
        `$${base + 8}::bigint`,
        `$${base + 9}::bigint`,
        `$${base + 10}::bigint`,
        `$${base + 11}::integer`,
        `$${base + 12}`,
        `$${base + 13}::timestamp`,
        `$${base + 14}::timestamp`,
      ];

      tuples.push(`(${placeholders.join(", ")})`);
      values.push(
        randomUUID(),
        channelId,
        video.youtubeVideoId,
        video.title,
        video.description,
        video.thumbnailUrl,
        video.publishedAt.toISOString(),
        video.viewCount === null ? null : video.viewCount.toString(),
        video.likeCount === null ? null : video.likeCount.toString(),
        video.commentCount === null ? null : video.commentCount.toString(),
        video.durationSeconds,
        video.durationRaw,
        nowIso,
        nowIso,
      );
    });

    const sql = `
      INSERT INTO "YouTubeVideo" (
        "id", "channelId", "youtubeVideoId", "title", "description", "thumbnailUrl",
        "publishedAt", "viewCount", "likeCount", "commentCount", "durationSeconds",
        "durationRaw", "createdAt", "updatedAt"
      ) VALUES ${tuples.join(", ")}
      ON CONFLICT ("channelId", "youtubeVideoId") DO UPDATE SET
        "title" = EXCLUDED."title",
        "description" = EXCLUDED."description",
        "thumbnailUrl" = EXCLUDED."thumbnailUrl",
        "publishedAt" = EXCLUDED."publishedAt",
        "viewCount" = EXCLUDED."viewCount",
        "likeCount" = EXCLUDED."likeCount",
        "commentCount" = EXCLUDED."commentCount",
        "durationSeconds" = EXCLUDED."durationSeconds",
        "durationRaw" = EXCLUDED."durationRaw",
        "updatedAt" = EXCLUDED."updatedAt"
    `;

    await prisma.$executeRawUnsafe(sql, ...values);
  }
}

function emptyCounts() {
  return {
    videosFound: 0,
    videosCreated: 0,
    videosUpdated: 0,
    analyticsDaysUpdated: 0,
    recordsUpdated: 0,
  };
}

/**
 * Synchronizes one user's YouTube channel, videos, and analytics.
 *
 * A database-backed lock stops two syncs for the same user from overlapping.
 */
export async function syncUserYouTube(
  userId: string,
  options: { trigger: SyncTrigger },
): Promise<SyncResult> {
  const prisma = getPrisma();
  const started = new Date();
  const counts = emptyCounts();
  let channelIdentity: SyncResult["channel"] = null;
  let historyId: string | null = null;

  const lockToken = await acquireSyncLock(userId);

  if (!lockToken) {
    const completed = new Date();

    return {
      ok: false,
      status: "failed",
      syncId: null,
      message: "A sync is already running for this account. Wait for it to finish.",
      errorCode: "sync_in_progress",
      channel: null,
      counts,
      startedAt: started.toISOString(),
      completedAt: completed.toISOString(),
      durationMs: completed.getTime() - started.getTime(),
    };
  }

  try {
    const history = await prisma.syncHistory.create({
      data: {
        userId,
        trigger: options.trigger,
        status: "running",
        startedAt: started,
      },
      select: { id: true },
    });

    historyId = history.id;

    const warnings: string[] = [];
    const googleAccount = await prisma.account.findFirst({
      where: { userId, provider: "google" },
      select: { id: true },
    });

    const access = await getValidGoogleAccessToken(userId);
    const channelData = await fetchMyChannel(access.accessToken);

    if (!channelData) {
      throw new SyncFailure(
        "no_channel",
        "This Google account does not have a YouTube channel.",
      );
    }

    channelIdentity = {
      youtubeChannelId: channelData.youtubeChannelId,
      title: channelData.title,
    };

    const channelRecord = await prisma.youTubeChannel.upsert({
      where: { userId },
      create: {
        userId,
        ...mapChannelFields(channelData),
      },
      update: mapChannelFields(channelData),
      select: { id: true },
    });

    await prisma.youTubeAccountConnection.upsert({
      where: { userId },
      create: {
        userId,
        accountId: googleAccount?.id ?? null,
        channelId: channelRecord.id,
        status: "connected",
      },
      update: {
        accountId: googleAccount?.id ?? null,
        channelId: channelRecord.id,
        status: "connected",
        lastError: null,
        lastErrorAt: null,
      },
    });

    if (channelData.uploadsPlaylistId) {
      try {
        const { videoIds, truncated } = await fetchVideoIds(
          access.accessToken,
          channelData.uploadsPlaylistId,
        );

        if (truncated) {
          warnings.push(
            `Only the newest ${videoIds.length} uploads were synced. The channel has more videos than the per-sync limit.`,
          );
        }

        const videos: YouTubeVideoData[] = [];

        for (let offset = 0; offset < videoIds.length; offset += VIDEO_BATCH_SIZE) {
          const batch = videoIds.slice(offset, offset + VIDEO_BATCH_SIZE);
          const details = await fetchVideosByIds(access.accessToken, batch);
          videos.push(...details);
        }

        const existingVideos = await prisma.youTubeVideo.findMany({
          where: { channelId: channelRecord.id },
          select: { youtubeVideoId: true },
        });
        const existingIds = new Set(existingVideos.map((video) => video.youtubeVideoId));

        counts.videosFound = videos.length;
        counts.videosCreated = videos.filter((video) => !existingIds.has(video.youtubeVideoId)).length;
        counts.videosUpdated = videos.length - counts.videosCreated;

        await bulkUpsertVideos(channelRecord.id, videos);
      } catch (caught) {
        if (caught instanceof YouTubeApiError && caught.code !== "unauthorized") {
          warnings.push(`Video sync stopped early: ${caught.message}`);
        } else {
          throw caught;
        }
      }
    }

    let analyticsSyncedAt: Date | null = null;

    try {
      const window = getDefaultAnalyticsSyncWindow();
      const analyticsDaysUpdated = await syncAnalyticsWindow({
        accessToken: access.accessToken,
        channelId: channelRecord.id,
        youtubeChannelId: channelData.youtubeChannelId,
        startDate: window.startDate,
        endDate: window.endDate,
      });

      counts.analyticsDaysUpdated = analyticsDaysUpdated;
      analyticsSyncedAt = new Date();
    } catch (caught) {
      if (caught instanceof GoogleAccessError) {
        throw caught;
      }

      if (caught instanceof YouTubeApiError && caught.code === "unauthorized") {
        throw caught;
      }

      if (caught instanceof YouTubeApiError) {
        warnings.push(`Analytics could not be synced: ${caught.message}`);
      } else {
        throw caught;
      }
    }

    counts.recordsUpdated =
      counts.videosCreated + counts.videosUpdated + counts.analyticsDaysUpdated;

    const completed = new Date();
    const durationMs = completed.getTime() - started.getTime();
    const status: SyncStatus = warnings.length > 0 ? "partial" : "success";
    const warningMessage = warnings.length > 0 ? warnings.join(" ") : null;
    const message =
      status === "success"
        ? `Sync completed. ${counts.videosFound} videos checked and ${counts.analyticsDaysUpdated} analytics days stored.`
        : `Sync completed with warnings. ${warnings.join(" ")}`;

    await prisma.youTubeChannel.update({
      where: { id: channelRecord.id },
      data: {
        lastSyncedAt: completed,
        ...(analyticsSyncedAt ? { analyticsSyncedAt } : {}),
      },
    });

    await prisma.youTubeAccountConnection.update({
      where: { userId },
      data: {
        status: "connected",
        lastSyncedAt: completed,
        lastSyncStatus: status,
        lastError: null,
        lastErrorAt: null,
      },
    });

    if (historyId) {
      await prisma.syncHistory.update({
        where: { id: historyId },
        data: {
          channelId: channelRecord.id,
          status,
          completedAt: completed,
          durationMs,
          channelUpdated: true,
          videosFound: counts.videosFound,
          videosCreated: counts.videosCreated,
          videosUpdated: counts.videosUpdated,
          analyticsDaysUpdated: counts.analyticsDaysUpdated,
          recordsUpdated: counts.recordsUpdated,
          warningMessage,
        },
      });
    }

    return {
      ok: true,
      status,
      syncId: historyId,
      message,
      errorCode: null,
      channel: channelIdentity,
      counts,
      startedAt: started.toISOString(),
      completedAt: completed.toISOString(),
      durationMs,
    };
  } catch (caught) {
    const completed = new Date();
    const durationMs = completed.getTime() - started.getTime();
    const classified = classifyError(caught);

    if (!(caught instanceof GoogleAccessError) && !(caught instanceof YouTubeApiError) && !(caught instanceof SyncFailure)) {
      console.error(
        "YouTube sync failed.",
        caught instanceof Error ? caught.name : "UnknownError",
      );
    }

    try {
      await prisma.youTubeAccountConnection.updateMany({
        where: { userId },
        data: {
          status: classified.needsReauth ? "needs_reauth" : "error",
          lastSyncStatus: "failed",
          lastError: classified.message,
          lastErrorAt: completed,
        },
      });
    } catch (updateError) {
      console.error(
        "Unable to record YouTube connection error.",
        updateError instanceof Error ? updateError.name : "UnknownError",
      );
    }

    if (historyId) {
      try {
        await prisma.syncHistory.update({
          where: { id: historyId },
          data: {
            status: "failed",
            completedAt: completed,
            durationMs,
            errorCode: classified.code,
            errorMessage: classified.message,
            channelUpdated: channelIdentity !== null,
            videosFound: counts.videosFound,
            videosCreated: counts.videosCreated,
            videosUpdated: counts.videosUpdated,
            analyticsDaysUpdated: counts.analyticsDaysUpdated,
            recordsUpdated: counts.recordsUpdated,
          },
        });
      } catch (updateError) {
        console.error(
          "Unable to record failed sync history.",
          updateError instanceof Error ? updateError.name : "UnknownError",
        );
      }
    }

    return {
      ok: false,
      status: "failed",
      syncId: historyId,
      message: classified.message,
      errorCode: classified.code,
      channel: channelIdentity,
      counts,
      startedAt: started.toISOString(),
      completedAt: completed.toISOString(),
      durationMs,
    };
  } finally {
    await releaseSyncLock(userId, lockToken);
  }
}

export type CronSyncSummary = {
  total: number;
  succeeded: number;
  partial: number;
  failed: number;
  results: Array<{
    userId: string;
    ok: boolean;
    status: SyncStatus;
    message: string;
    errorCode: string | null;
  }>;
};

export async function syncAllConnectedYouTubeAccounts(options?: {
  limit?: number;
}): Promise<CronSyncSummary> {
  const prisma = getPrisma();
  const connections = await prisma.youTubeAccountConnection.findMany({
    where: {
      status: { not: "needs_reauth" },
      account: { isNot: null },
    },
    orderBy: { lastSyncedAt: "asc" },
    take: options?.limit ?? 25,
    select: { userId: true },
  });

  const summary: CronSyncSummary = {
    total: connections.length,
    succeeded: 0,
    partial: 0,
    failed: 0,
    results: [],
  };

  for (const connection of connections) {
    const result = await syncUserYouTube(connection.userId, { trigger: "cron" });

    if (result.status === "success") {
      summary.succeeded += 1;
    } else if (result.status === "partial") {
      summary.partial += 1;
    } else {
      summary.failed += 1;
    }

    summary.results.push({
      userId: connection.userId,
      ok: result.ok,
      status: result.status,
      message: result.message,
      errorCode: result.errorCode,
    });
  }

  return summary;
}
