import "server-only";

type RateLimitOptions = {
  limit: number;
  windowMs: number;
};

type RateLimitBucket = {
  count: number;
  resetAt: number;
};

type RateLimitResult = {
  allowed: boolean;
  retryAfterSeconds: number;
};

const MAX_BUCKETS = 5_000;

const globalForRateLimit = globalThis as unknown as {
  metricflowRateLimitBuckets?: Map<string, RateLimitBucket>;
};

const buckets =
  (globalForRateLimit.metricflowRateLimitBuckets ??= new Map<string, RateLimitBucket>());

function removeExpiredBuckets(now: number): void {
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) {
      buckets.delete(key);
    }
  }
}

export function getClientIdentifier(request: Request): string {
  const forwardedFor = request.headers.get("x-forwarded-for");

  if (forwardedFor) {
    return forwardedFor.split(",")[0]?.trim() || "unknown";
  }

  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

/**
 * Best-effort, per-instance limiter. Use a shared store for strict limits
 * across multiple server instances.
 */
export function checkRateLimit(key: string, options: RateLimitOptions): RateLimitResult {
  const now = Date.now();
  const bucket = buckets.get(key);

  if (!bucket || bucket.resetAt <= now) {
    if (buckets.size >= MAX_BUCKETS) {
      removeExpiredBuckets(now);

      while (buckets.size >= MAX_BUCKETS) {
        const oldestKey = buckets.keys().next().value;

        if (oldestKey === undefined) {
          break;
        }

        buckets.delete(oldestKey);
      }
    }

    buckets.set(key, { count: 1, resetAt: now + options.windowMs });

    return { allowed: true, retryAfterSeconds: 0 };
  }

  if (bucket.count >= options.limit) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
    };
  }

  bucket.count += 1;

  return { allowed: true, retryAfterSeconds: 0 };
}
