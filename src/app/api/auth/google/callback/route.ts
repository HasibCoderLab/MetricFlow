import { NextResponse, type NextRequest } from "next/server";

import { type AuthErrorCode } from "@/lib/auth-errors";
import {
  createGoogleSession,
  getSessionCookieOptions,
  SESSION_COOKIE_NAME,
} from "@/lib/auth";
import { getServerEnv } from "@/lib/env";
import {
  exchangeGoogleCode,
  GoogleOAuthError,
  hasRequiredYouTubeScopes,
  isMatchingOAuthState,
  OAUTH_TRANSACTION_COOKIE_NAME,
  readOAuthTransaction,
  revokeGoogleGrant,
  verifyGoogleIdToken,
  type GoogleTokenResponse,
} from "@/lib/google-oauth";
import { checkRateLimit, getClientIdentifier } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function isSecureCookie(request: Request): boolean {
  try {
    return getServerEnv().APP_URL.startsWith("https://");
  } catch {
    return new URL(request.url).protocol === "https:";
  }
}

function clearTransactionCookie(response: NextResponse, request: Request): void {
  response.cookies.set(OAUTH_TRANSACTION_COOKIE_NAME, "", {
    httpOnly: true,
    secure: isSecureCookie(request),
    sameSite: "lax",
    path: "/api/auth/google",
    maxAge: 0,
  });
}

function buildHomeUrl(request: Request, errorCode: AuthErrorCode): URL {
  let origin = new URL(request.url).origin;

  try {
    origin = getServerEnv().APP_URL;
  } catch {
    // The request origin is the only safe fallback when configuration is missing.
  }

  const url = new URL("/", origin);

  url.searchParams.set("authError", errorCode);

  return url;
}

function createErrorRedirect(request: Request, errorCode: AuthErrorCode): NextResponse {
  const response = NextResponse.redirect(buildHomeUrl(request, errorCode));

  clearTransactionCookie(response, request);
  response.headers.set("Cache-Control", "no-store");

  return response;
}

export async function GET(request: NextRequest): Promise<NextResponse> {
  const rateLimit = checkRateLimit(`google-callback:${getClientIdentifier(request)}`, {
    limit: 60,
    windowMs: 60_000,
  });

  if (!rateLimit.allowed) {
    return createErrorRedirect(request, "rate_limited");
  }

  try {
    getServerEnv();
  } catch (error) {
    console.error(
      "Unable to complete Google sign-in.",
      error instanceof Error ? error.message : "Unknown error",
    );

    return createErrorRedirect(request, "config");
  }

  const params = request.nextUrl.searchParams;
  const googleError = params.get("error");
  const code = params.get("code");
  const state = params.get("state");

  if (googleError) {
    return createErrorRedirect(
      request,
      googleError === "access_denied" ? "access_denied" : "oauth_failed",
    );
  }

  if (!code || !state || code.length > 4_096 || state.length > 512) {
    return createErrorRedirect(request, "invalid_state");
  }

  const transactionCookie = request.cookies.get(OAUTH_TRANSACTION_COOKIE_NAME)?.value;

  if (!transactionCookie) {
    return createErrorRedirect(request, "invalid_state");
  }

  const transaction = await readOAuthTransaction(transactionCookie);

  if (!transaction || !isMatchingOAuthState(transaction.state, state)) {
    return createErrorRedirect(request, "invalid_state");
  }

  let tokens: GoogleTokenResponse | null = null;

  try {
    tokens = await exchangeGoogleCode(code, transaction.codeVerifier);

    if (!hasRequiredYouTubeScopes(tokens.scope)) {
      await revokeGoogleGrant(tokens.refresh_token ?? tokens.access_token);

      return createErrorRedirect(request, "youtube_scope_required");
    }

    const identity = await verifyGoogleIdToken(tokens.id_token, transaction.nonce);
    const session = await createGoogleSession(identity, tokens);
    const env = getServerEnv();
    const response = NextResponse.redirect(new URL("/dashboard", env.APP_URL));

    response.cookies.set(
      SESSION_COOKIE_NAME,
      session.token,
      getSessionCookieOptions(env.APP_URL.startsWith("https://")),
    );
    clearTransactionCookie(response, request);
    response.headers.set("Cache-Control", "no-store");

    return response;
  } catch (error) {
    if (tokens) {
      await revokeGoogleGrant(tokens.refresh_token ?? tokens.access_token);
    }

    const errorCode =
      error instanceof GoogleOAuthError
        ? error.code
        : error instanceof Error
          ? error.name
          : "UnknownError";

    console.error("Google sign-in failed.", errorCode);

    return createErrorRedirect(request, "oauth_failed");
  }
}
