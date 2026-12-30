import "server-only";

import { createHash, hkdfSync, randomBytes, timingSafeEqual } from "node:crypto";

import {
  createRemoteJWKSet,
  EncryptJWT,
  jwtDecrypt,
  jwtVerify,
  type JWTPayload,
} from "jose";
import { z } from "zod";

import { getServerEnv } from "./env";

const GOOGLE_AUTHORIZATION_ENDPOINT = "https://accounts.google.com/o/oauth2/v2/auth";
const GOOGLE_TOKEN_ENDPOINT = "https://oauth2.googleapis.com/token";
const GOOGLE_REVOCATION_ENDPOINT = "https://oauth2.googleapis.com/revoke";
const GOOGLE_JWKS_URL = "https://www.googleapis.com/oauth2/v3/certs";
const GOOGLE_ISSUERS = ["https://accounts.google.com", "accounts.google.com"];

const OAUTH_TRANSACTION_ISSUER = "metricflow";
const OAUTH_TRANSACTION_AUDIENCE = "metricflow:google-oauth";
const OAUTH_TRANSACTION_TTL_SECONDS = 10 * 60;

export const OAUTH_TRANSACTION_COOKIE_NAME = "metricflow_oauth_tx";
export const OAUTH_TRANSACTION_COOKIE_MAX_AGE = OAUTH_TRANSACTION_TTL_SECONDS;

export const YOUTUBE_READONLY_SCOPE = "https://www.googleapis.com/auth/youtube.readonly";
export const YOUTUBE_ANALYTICS_READONLY_SCOPE =
  "https://www.googleapis.com/auth/yt-analytics.readonly";

const GOOGLE_SCOPES = [
  "openid",
  "email",
  "profile",
  YOUTUBE_READONLY_SCOPE,
  YOUTUBE_ANALYTICS_READONLY_SCOPE,
] as const;

const REQUIRED_GRANTED_SCOPES = [
  "openid",
  YOUTUBE_READONLY_SCOPE,
  YOUTUBE_ANALYTICS_READONLY_SCOPE,
] as const;

const googleJwks = createRemoteJWKSet(new URL(GOOGLE_JWKS_URL), {
  cooldownDuration: 30_000,
  cacheMaxAge: 10 * 60_000,
});

const oauthTransactionSchema = z.object({
  state: z.string().min(16),
  nonce: z.string().min(16),
  codeVerifier: z.string().min(32),
});

const tokenResponseSchema = z.object({
  access_token: z.string().min(1),
  expires_in: z.coerce.number().int().positive(),
  refresh_token: z.string().min(1).optional(),
  scope: z.string().min(1),
  token_type: z.string().min(1),
  id_token: z.string().min(1),
});

const tokenErrorSchema = z.object({
  error: z.string().min(1),
});

const googleClaimsSchema = z.object({
  sub: z.string().min(1),
  email: z.string().email(),
  email_verified: z.union([z.boolean(), z.literal("true")]),
  name: z.string().optional(),
  picture: z.string().url().optional(),
  nonce: z.string().min(1),
  azp: z.string().optional(),
});

export type OAuthTransaction = z.infer<typeof oauthTransactionSchema>;

export type GoogleTokenResponse = z.infer<typeof tokenResponseSchema>;

export type GoogleIdentity = {
  sub: string;
  email: string;
  name: string | null;
  image: string | null;
};

export class GoogleOAuthError extends Error {
  readonly code: string;

  constructor(code: string) {
    super(code);
    this.name = "GoogleOAuthError";
    this.code = code;
  }
}

function getTransactionKey(secret: string): Uint8Array {
  const derivedKey = hkdfSync(
    "sha256",
    Buffer.from(secret, "utf8"),
    Buffer.from("metricflow.oauth", "utf8"),
    Buffer.from("oauth-transaction-v1", "utf8"),
    32,
  );

  return new Uint8Array(derivedKey);
}

function safeEqualStrings(left: string, right: string): boolean {
  const leftBuffer = Buffer.from(left, "utf8");
  const rightBuffer = Buffer.from(right, "utf8");

  return (
    leftBuffer.length === rightBuffer.length && timingSafeEqual(leftBuffer, rightBuffer)
  );
}

function getRedirectUri(appUrl: string): string {
  return `${appUrl}/api/auth/google/callback`;
}

export async function createGoogleAuthorization(): Promise<{
  authorizationUrl: string;
  transactionToken: string;
}> {
  const env = getServerEnv();
  const state = randomBytes(32).toString("base64url");
  const nonce = randomBytes(32).toString("base64url");
  const codeVerifier = randomBytes(32).toString("base64url");
  const codeChallenge = createHash("sha256").update(codeVerifier).digest("base64url");

  const transactionToken = await new EncryptJWT({ state, nonce, codeVerifier })
    .setProtectedHeader({ alg: "dir", enc: "A256GCM" })
    .setIssuer(OAUTH_TRANSACTION_ISSUER)
    .setAudience(OAUTH_TRANSACTION_AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(Math.floor(Date.now() / 1000) + OAUTH_TRANSACTION_TTL_SECONDS)
    .encrypt(getTransactionKey(env.AUTH_SECRET));

  const params = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID,
    redirect_uri: getRedirectUri(env.APP_URL),
    response_type: "code",
    scope: GOOGLE_SCOPES.join(" "),
    access_type: "offline",
    prompt: "consent",
    include_granted_scopes: "true",
    state,
    code_challenge: codeChallenge,
    code_challenge_method: "S256",
    nonce,
  });

  return {
    authorizationUrl: `${GOOGLE_AUTHORIZATION_ENDPOINT}?${params.toString()}`,
    transactionToken,
  };
}

export async function readOAuthTransaction(token: string): Promise<OAuthTransaction | null> {
  try {
    const env = getServerEnv();
    const { payload } = await jwtDecrypt(
      token,
      getTransactionKey(env.AUTH_SECRET),
      {
        issuer: OAUTH_TRANSACTION_ISSUER,
        audience: OAUTH_TRANSACTION_AUDIENCE,
      },
    );
    const parsed = oauthTransactionSchema.safeParse(payload);

    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export function isMatchingOAuthState(expected: string, received: string): boolean {
  return safeEqualStrings(expected, received);
}

export function hasRequiredYouTubeScopes(scope: string): boolean {
  const grantedScopes = new Set(scope.split(/\s+/).filter(Boolean));

  return REQUIRED_GRANTED_SCOPES.every((requiredScope) => grantedScopes.has(requiredScope));
}

export async function exchangeGoogleCode(
  code: string,
  codeVerifier: string,
): Promise<GoogleTokenResponse> {
  const env = getServerEnv();

  const body = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID,
    client_secret: env.GOOGLE_CLIENT_SECRET,
    code,
    code_verifier: codeVerifier,
    grant_type: "authorization_code",
    redirect_uri: getRedirectUri(env.APP_URL),
  });

  let response: Response;

  try {
    response = await fetch(GOOGLE_TOKEN_ENDPOINT, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body,
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    throw new GoogleOAuthError("token_endpoint_unreachable");
  }

  const rawBody: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const parsedError = tokenErrorSchema.safeParse(rawBody);

    throw new GoogleOAuthError(parsedError.success ? parsedError.data.error : "token_exchange_failed");
  }

  const parsedTokens = tokenResponseSchema.safeParse(rawBody);

  if (!parsedTokens.success) {
    throw new GoogleOAuthError("invalid_token_response");
  }

  return parsedTokens.data;
}

export async function verifyGoogleIdToken(
  idToken: string,
  expectedNonce: string,
): Promise<GoogleIdentity> {
  const env = getServerEnv();
  let payload: JWTPayload;

  try {
    const verified = await jwtVerify(idToken, googleJwks, {
      issuer: GOOGLE_ISSUERS,
      audience: env.GOOGLE_CLIENT_ID,
      algorithms: ["RS256"],
      clockTolerance: 5,
    });

    payload = verified.payload;
  } catch {
    throw new GoogleOAuthError("invalid_id_token");
  }

  const parsedClaims = googleClaimsSchema.safeParse(payload);

  if (!parsedClaims.success) {
    throw new GoogleOAuthError("invalid_id_token");
  }

  const claims = parsedClaims.data;

  if (!safeEqualStrings(claims.nonce, expectedNonce)) {
    throw new GoogleOAuthError("invalid_nonce");
  }

  if (claims.azp && claims.azp !== env.GOOGLE_CLIENT_ID) {
    throw new GoogleOAuthError("invalid_authorized_party");
  }

  if (claims.email_verified !== true && claims.email_verified !== "true") {
    throw new GoogleOAuthError("email_not_verified");
  }

  return {
    sub: claims.sub,
    email: claims.email,
    name: claims.name ?? null,
    image: claims.picture ?? null,
  };
}

export async function revokeGoogleGrant(token: string): Promise<void> {
  try {
    const response = await fetch(GOOGLE_REVOCATION_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({ token }),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });

    if (!response.ok) {
      console.error("Google grant revocation returned a non-success status.");
    }
  } catch {
    console.error("Google grant revocation request failed.");
  }
}
