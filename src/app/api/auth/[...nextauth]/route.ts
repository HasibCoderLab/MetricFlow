import { NextResponse, type NextRequest } from "next/server";

import { handlers } from "@/auth";
import { getServerEnv } from "@/lib/env";
import { checkRateLimit, getClientIdentifier } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type RateLimitRule = {
  key: string;
  limit: number;
};

const RATE_LIMIT_RULES: Record<string, RateLimitRule> = {
  "/api/auth/signin/google": { key: "google-signin", limit: 20 },
  "/api/auth/callback/google": { key: "google-callback", limit: 60 },
};

function rateLimitResponse(request: NextRequest, retryAfterSeconds: number): NextResponse {
  let origin = request.nextUrl.origin;

  try {
    origin = getServerEnv().APP_URL;
  } catch {
    // The request origin is the only safe fallback when configuration is missing.
  }

  const url = new URL("/login", origin);
  url.searchParams.set("error", "RateLimited");

  const response = NextResponse.redirect(url);

  response.headers.set("Retry-After", String(retryAfterSeconds));
  response.headers.set("Cache-Control", "no-store");

  return response;
}

async function handleRequest(
  request: NextRequest,
  method: "GET" | "POST",
): Promise<Response> {
  const rule = RATE_LIMIT_RULES[request.nextUrl.pathname];

  if (rule) {
    const result = checkRateLimit(
      `${rule.key}:${getClientIdentifier(request.headers)}`,
      { limit: rule.limit, windowMs: 60_000 },
    );

    if (!result.allowed) {
      return rateLimitResponse(request, result.retryAfterSeconds);
    }
  }

  return handlers[method](request);
}

export function GET(request: NextRequest): Promise<Response> {
  return handleRequest(request, "GET");
}

export function POST(request: NextRequest): Promise<Response> {
  return handleRequest(request, "POST");
}
