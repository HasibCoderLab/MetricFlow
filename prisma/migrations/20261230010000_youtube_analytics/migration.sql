
-- CreateTable
CREATE TABLE "YouTubeChannel" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "youtubeChannelId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "customUrl" TEXT,
    "thumbnailUrl" TEXT,
    "country" TEXT,
    "subscriberCount" BIGINT,
    "hiddenSubscriberCount" BOOLEAN NOT NULL DEFAULT false,
    "viewCount" BIGINT,
    "videoCount" INTEGER,
    "publishedAt" TIMESTAMP(3),
    "uploadsPlaylistId" TEXT,
    "analyticsSyncedAt" TIMESTAMP(3),
    "lastSyncedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "YouTubeChannel_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "YouTubeAccountConnection" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "accountId" TEXT,
    "channelId" TEXT,
    "status" TEXT NOT NULL DEFAULT 'connected',
    "lastError" TEXT,
    "lastErrorAt" TIMESTAMP(3),
    "lastSyncedAt" TIMESTAMP(3),
    "lastSyncStatus" TEXT,
    "syncLockedAt" TIMESTAMP(3),
    "syncLockToken" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "YouTubeAccountConnection_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "YouTubeVideo" (
    "id" TEXT NOT NULL,
    "channelId" TEXT NOT NULL,
    "youtubeVideoId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "thumbnailUrl" TEXT,
    "publishedAt" TIMESTAMP(3) NOT NULL,
    "viewCount" BIGINT,
    "likeCount" BIGINT,
    "commentCount" BIGINT,
    "durationSeconds" INTEGER,
    "durationRaw" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "YouTubeVideo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "YouTubeAnalyticsDaily" (
    "id" TEXT NOT NULL,
    "channelId" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "views" BIGINT NOT NULL DEFAULT 0,
    "estimatedMinutesWatched" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "averageViewDuration" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "averageViewPercentage" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "subscribersGained" INTEGER NOT NULL DEFAULT 0,
    "subscribersLost" INTEGER NOT NULL DEFAULT 0,
    "likes" BIGINT NOT NULL DEFAULT 0,
    "comments" BIGINT NOT NULL DEFAULT 0,
    "shares" BIGINT NOT NULL DEFAULT 0,
    "fetchedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "YouTubeAnalyticsDaily_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SyncHistory" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "channelId" TEXT,
    "trigger" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),
    "durationMs" INTEGER,
    "channelUpdated" BOOLEAN NOT NULL DEFAULT false,
    "videosFound" INTEGER NOT NULL DEFAULT 0,
    "videosCreated" INTEGER NOT NULL DEFAULT 0,
    "videosUpdated" INTEGER NOT NULL DEFAULT 0,
    "analyticsDaysUpdated" INTEGER NOT NULL DEFAULT 0,
    "recordsUpdated" INTEGER NOT NULL DEFAULT 0,
    "errorCode" TEXT,
    "errorMessage" TEXT,
    "warningMessage" TEXT,

    CONSTRAINT "SyncHistory_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "YouTubeChannel_userId_key" ON "YouTubeChannel"("userId");

-- CreateIndex
CREATE INDEX "YouTubeChannel_userId_idx" ON "YouTubeChannel"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "YouTubeChannel_userId_youtubeChannelId_key" ON "YouTubeChannel"("userId", "youtubeChannelId");

-- CreateIndex
CREATE UNIQUE INDEX "YouTubeAccountConnection_userId_key" ON "YouTubeAccountConnection"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "YouTubeAccountConnection_accountId_key" ON "YouTubeAccountConnection"("accountId");

-- CreateIndex
CREATE UNIQUE INDEX "YouTubeAccountConnection_channelId_key" ON "YouTubeAccountConnection"("channelId");

-- CreateIndex
CREATE INDEX "YouTubeAccountConnection_status_idx" ON "YouTubeAccountConnection"("status");

-- CreateIndex
CREATE INDEX "YouTubeVideo_channelId_publishedAt_idx" ON "YouTubeVideo"("channelId", "publishedAt");

-- CreateIndex
CREATE UNIQUE INDEX "YouTubeVideo_channelId_youtubeVideoId_key" ON "YouTubeVideo"("channelId", "youtubeVideoId");

-- CreateIndex
CREATE INDEX "YouTubeAnalyticsDaily_channelId_date_idx" ON "YouTubeAnalyticsDaily"("channelId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "YouTubeAnalyticsDaily_channelId_date_key" ON "YouTubeAnalyticsDaily"("channelId", "date");

-- CreateIndex
CREATE INDEX "SyncHistory_userId_startedAt_idx" ON "SyncHistory"("userId", "startedAt");

-- CreateIndex
CREATE INDEX "SyncHistory_channelId_startedAt_idx" ON "SyncHistory"("channelId", "startedAt");

-- AddForeignKey
ALTER TABLE "YouTubeChannel" ADD CONSTRAINT "YouTubeChannel_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "YouTubeAccountConnection" ADD CONSTRAINT "YouTubeAccountConnection_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "YouTubeAccountConnection" ADD CONSTRAINT "YouTubeAccountConnection_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "Account"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "YouTubeAccountConnection" ADD CONSTRAINT "YouTubeAccountConnection_channelId_fkey" FOREIGN KEY ("channelId") REFERENCES "YouTubeChannel"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "YouTubeVideo" ADD CONSTRAINT "YouTubeVideo_channelId_fkey" FOREIGN KEY ("channelId") REFERENCES "YouTubeChannel"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "YouTubeAnalyticsDaily" ADD CONSTRAINT "YouTubeAnalyticsDaily_channelId_fkey" FOREIGN KEY ("channelId") REFERENCES "YouTubeChannel"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SyncHistory" ADD CONSTRAINT "SyncHistory_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SyncHistory" ADD CONSTRAINT "SyncHistory_channelId_fkey" FOREIGN KEY ("channelId") REFERENCES "YouTubeChannel"("id") ON DELETE SET NULL ON UPDATE CASCADE;

