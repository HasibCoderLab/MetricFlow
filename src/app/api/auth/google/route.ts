import { NextResponse } from "next/server";

import { getServerEnv } from "@/lib/env";
import {
  createGoogleAuthorization,
  OAUTH_TRANSACTION_COOKIE_MAX_AGE,
  OAUTH_TRANSACTION_COOKIE_NAME,
} from "@/lib/google-oauth";
import { checkRateLimit, getClientIdentifier } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function redirectToHome(request: Request, errorCode: string): NextResponse {
  let origin = new URL(request.url).origin;

  try {
    origin = getServerEnv().APP_URL;
  } catch {
    // The request origin is the only safe fallback when configuration is missing.
  }

  const redirectUrl = new URL("/", origin);

  redirectUrl.searchParams.set("authError", errorCode);

  const response = NextResponse.redirect(redirectUrl);

  response.headers.set("Cache-Control", "no-store");

  return response;
}

export async function GET(request: Request): Promise<NextResponse> {
  const rateLimit = checkRateLimit(`google-start:${getClientIdentifier(request)}`, {
    limit: 20,
    windowMs: 60_000,
  });

  if (!rateLimit.allowed) {
    const response = redirectToHome(request, "rate_limited");

    response.headers.set("Retry-After", String(rateLimit.retryAfterSeconds));

    return response;
  }

  let env: ReturnType<typeof getServerEnv>;

  try {
    env = getServerEnv();
  } catch (error) {
    console.error(
      "Unable to start Google sign-in.",
      error instanceof Error ? error.message : "Unknown error",
    );

    return redirectToHome(request, "config");
  }

  try {
    const { authorizationUrl, transactionToken } = await createGoogleAuthorization();
    const response = NextResponse.redirect(authorizationUrl);

    response.cookies.set(OAUTH_TRANSACTION_COOKIE_NAME, transactionToken, {
      httpOnly: true,
      secure: env.APP_URL.startsWith("https://"),
      sameSite: "lax",
      path: "/api/auth/google",
      maxAge: OAUTH_TRANSACTION_COOKIE_MAX_AGE,
    });
    response.headers.set("Cache-Control", "no-store");

    return response;
  } catch (error) {
    console.error(
      "Unable to start Google sign-in.",
      error instanceof Error ? error.name : "Unknown error",
    );

    return redirectToHome(request, "oauth_failed");
  }
}
