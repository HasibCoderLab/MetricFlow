import { jsonError, safeStringEqual } from "@/lib/api";
import { getServerEnv } from "@/lib/env";
import { syncAllConnectedYouTubeAccounts } from "@/lib/youtube/sync";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;

export async function GET(request: Request): Promise<Response> {
  let cronSecret: string | undefined;

  try {
    cronSecret = getServerEnv().CRON_SECRET;
  } catch {
    return jsonError(503, "Server environment is not configured.", { code: "not_configured" });
  }

  if (!cronSecret) {
    return jsonError(503, "Scheduled sync is not configured. Set CRON_SECRET.", {
      code: "cron_not_configured",
    });
  }

  const authorization = request.headers.get("authorization");
  const provided = authorization?.startsWith("Bearer ")
    ? authorization.slice("Bearer ".length).trim()
    : null;

  if (!provided || !safeStringEqual(provided, cronSecret)) {
    return jsonError(401, "Invalid cron credentials.", { code: "unauthorized" });
  }

  try {
    const summary = await syncAllConnectedYouTubeAccounts();

    return Response.json(
      { ok: true, ...summary },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error(
      "Scheduled YouTube sync failed.",
      error instanceof Error ? error.name : "UnknownError",
    );

    return jsonError(500, "Scheduled sync failed.", { code: "cron_failed" });
  }
}
