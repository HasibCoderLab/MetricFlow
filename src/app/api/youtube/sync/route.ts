import { getCurrentUser } from "@/lib/auth";
import { isAllowedRequestOrigin, jsonError } from "@/lib/api";
import { checkRateLimit } from "@/lib/rate-limit";
import { syncUserYouTube } from "@/lib/youtube/sync";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: Request): Promise<Response> {
  if (!isAllowedRequestOrigin(request)) {
    return jsonError(403, "This request origin is not allowed.");
  }

  const user = await getCurrentUser();

  if (!user) {
    return jsonError(401, "Sign in to sync your YouTube channel.", { code: "unauthenticated" });
  }

  const rateLimit = checkRateLimit(`youtube-sync:${user.id}`, {
    limit: 6,
    windowMs: 60_000,
  });

  if (!rateLimit.allowed) {
    return jsonError(429, "Too many sync requests. Wait a minute and try again.", {
      code: "rate_limited",
      headers: { "Retry-After": String(rateLimit.retryAfterSeconds) },
    });
  }

  try {
    const result = await syncUserYouTube(user.id, { trigger: "manual" });
    const status = result.ok ? 200 : result.errorCode === "sync_in_progress" ? 409 : 422;

    return Response.json(result, {
      status,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error(
      "Manual YouTube sync request failed.",
      error instanceof Error ? error.name : "UnknownError",
    );

    return jsonError(500, "Sync failed unexpectedly. Try again later.", { code: "sync_failed" });
  }
}
