import "server-only";

import { getPrisma } from "@/lib/prisma";

export type DashboardChannel = {
  id: string;
  youtubeChannelId: string;
  title: string;
  description: string;
  customUrl: string | null;
  thumbnailUrl: string | null;
  country: string | null;
  subscriberCount: number | null;
  hiddenSubscriberCount: boolean;
  viewCount: number | null;
  videoCount: number | null;
  publishedAt: string | null;
  uploadsPlaylistId: string | null;
  lastSyncedAt: string | null;
  analyticsSyncedAt: string | null;
};

export type DashboardVideo = {
  youtubeVideoId: string;
  title: string;
  description: string;
  thumbnailUrl: string | null;
  publishedAt: string;
  viewCount: number | null;
  likeCount: number | null;
  commentCount: number | null;
  durationSeconds: number | null;
  engagementRate: number | null;
};

export type ConnectionState = {
  status: "connected" | "needs_reauth" | "error" | "not_connected";
  lastSyncedAt: string | null;
  lastSyncStatus: string | null;
  lastError: string | null;
  lastErrorAt: string | null;
};

export type SyncHistoryItem = {
  id: string;
  trigger: string;
  status: string;
  startedAt: string;
  completedAt: string | null;
  durationMs: number | null;
  videosFound: number;
  videosCreated: number;
  videosUpdated: number;
  analyticsDaysUpdated: number;
  recordsUpdated: number;
  errorCode: string | null;
  errorMessage: string | null;
  warningMessage: string | null;
};

function toSafeNumber(value: bigint | null | undefined): number | null {
  if (value === null || value === undefined) {
    return null;
  }

  return Number(value);
}

function calculateEngagementRate(
  views: number | null,
  likes: number | null,
  comments: number | null,
): number | null {
  if (!views || views <= 0) {
    return null;
  }

  return ((likes ?? 0) + (comments ?? 0)) / views * 100;
}

type ChannelRecord = {
  id: string;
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
  lastSyncedAt: Date | null;
  analyticsSyncedAt: Date | null;
};

function mapChannel(record: ChannelRecord): DashboardChannel {
  return {
    id: record.id,
    youtubeChannelId: record.youtubeChannelId,
    title: record.title,
    description: record.description,
    customUrl: record.customUrl,
    thumbnailUrl: record.thumbnailUrl,
    country: record.country,
    subscriberCount: toSafeNumber(record.subscriberCount),
    hiddenSubscriberCount: record.hiddenSubscriberCount,
    viewCount: toSafeNumber(record.viewCount),
    videoCount: record.videoCount,
    publishedAt: record.publishedAt ? record.publishedAt.toISOString() : null,
    uploadsPlaylistId: record.uploadsPlaylistId,
    lastSyncedAt: record.lastSyncedAt ? record.lastSyncedAt.toISOString() : null,
    analyticsSyncedAt: record.analyticsSyncedAt
      ? record.analyticsSyncedAt.toISOString()
      : null,
  };
}

type VideoRecord = {
  youtubeVideoId: string;
  title: string;
  description: string;
  thumbnailUrl: string | null;
  publishedAt: Date;
  viewCount: bigint | null;
  likeCount: bigint | null;
  commentCount: bigint | null;
  durationSeconds: number | null;
};

function mapVideo(record: VideoRecord): DashboardVideo {
  const viewCount = toSafeNumber(record.viewCount);
  const likeCount = toSafeNumber(record.likeCount);
  const commentCount = toSafeNumber(record.commentCount);

  return {
    youtubeVideoId: record.youtubeVideoId,
    title: record.title,
    description: record.description,
    thumbnailUrl: record.thumbnailUrl,
    publishedAt: record.publishedAt.toISOString(),
    viewCount,
    likeCount,
    commentCount,
    durationSeconds: record.durationSeconds,
    engagementRate: calculateEngagementRate(viewCount, likeCount, commentCount),
  };
}

const videoSelect = {
  youtubeVideoId: true,
  title: true,
  description: true,
  thumbnailUrl: true,
  publishedAt: true,
  viewCount: true,
  likeCount: true,
  commentCount: true,
  durationSeconds: true,
} as const;

export async function getDashboardChannel(userId: string): Promise<DashboardChannel | null> {
  const record = await getPrisma().youTubeChannel.findUnique({
    where: { userId },
    select: {
      id: true,
      youtubeChannelId: true,
      title: true,
      description: true,
      customUrl: true,
      thumbnailUrl: true,
      country: true,
      subscriberCount: true,
      hiddenSubscriberCount: true,
      viewCount: true,
      videoCount: true,
      publishedAt: true,
      uploadsPlaylistId: true,
      lastSyncedAt: true,
      analyticsSyncedAt: true,
    },
  });

  return record ? mapChannel(record) : null;
}

export async function getConnectionState(userId: string): Promise<ConnectionState> {
  const record = await getPrisma().youTubeAccountConnection.findUnique({
    where: { userId },
    select: {
      status: true,
      lastSyncedAt: true,
      lastSyncStatus: true,
      lastError: true,
      lastErrorAt: true,
    },
  });

  if (!record) {
    return {
      status: "not_connected",
      lastSyncedAt: null,
      lastSyncStatus: null,
      lastError: null,
      lastErrorAt: null,
    };
  }

  const status =
    record.status === "connected" ||
    record.status === "needs_reauth" ||
    record.status === "error"
      ? record.status
      : "error";

  return {
    status,
    lastSyncedAt: record.lastSyncedAt ? record.lastSyncedAt.toISOString() : null,
    lastSyncStatus: record.lastSyncStatus,
    lastError: record.lastError,
    lastErrorAt: record.lastErrorAt ? record.lastErrorAt.toISOString() : null,
  };
}

export async function getRecentVideos(
  channelId: string,
  take = 6,
): Promise<DashboardVideo[]> {
  const rows = await getPrisma().youTubeVideo.findMany({
    where: { channelId },
    orderBy: { publishedAt: "desc" },
    take,
    select: videoSelect,
  });

  return rows.map(mapVideo);
}

export async function getTopVideos(
  channelId: string,
  take = 10,
): Promise<DashboardVideo[]> {
  const rows = await getPrisma().youTubeVideo.findMany({
    where: { channelId },
    orderBy: { viewCount: { sort: "desc", nulls: "last" } },
    take,
    select: videoSelect,
  });

  return rows.map(mapVideo);
}

export async function getAllVideos(channelId: string): Promise<DashboardVideo[]> {
  const rows = await getPrisma().youTubeVideo.findMany({
    where: { channelId },
    orderBy: { publishedAt: "desc" },
    select: videoSelect,
  });

  return rows.map(mapVideo);
}

export async function getSyncHistory(
  userId: string,
  take = 8,
): Promise<SyncHistoryItem[]> {
  const rows = await getPrisma().syncHistory.findMany({
    where: { userId },
    orderBy: { startedAt: "desc" },
    take,
    select: {
      id: true,
      trigger: true,
      status: true,
      startedAt: true,
      completedAt: true,
      durationMs: true,
      videosFound: true,
      videosCreated: true,
      videosUpdated: true,
      analyticsDaysUpdated: true,
      recordsUpdated: true,
      errorCode: true,
      errorMessage: true,
      warningMessage: true,
    },
  });

  return rows.map((row) => ({
    id: row.id,
    trigger: row.trigger,
    status: row.status,
    startedAt: row.startedAt.toISOString(),
    completedAt: row.completedAt ? row.completedAt.toISOString() : null,
    durationMs: row.durationMs,
    videosFound: row.videosFound,
    videosCreated: row.videosCreated,
    videosUpdated: row.videosUpdated,
    analyticsDaysUpdated: row.analyticsDaysUpdated,
    recordsUpdated: row.recordsUpdated,
    errorCode: row.errorCode,
    errorMessage: row.errorMessage,
    warningMessage: row.warningMessage,
  }));
}
