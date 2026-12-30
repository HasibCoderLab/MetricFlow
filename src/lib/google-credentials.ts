import "server-only";

import { z } from "zod";

import { decryptOAuthToken, encryptOAuthToken } from "./crypto";
import { getServerEnv } from "./env";
import { getPrisma } from "./prisma";

export const YOUTUBE_READONLY_SCOPE = "https://www.googleapis.com/auth/youtube.readonly";
export const YOUTUBE_ANALYTICS_READONLY_SCOPE =
  "https://www.googleapis.com/auth/yt-analytics.readonly";

export const GOOGLE_SCOPES = [
  "openid",
  "email",
  "profile",
  YOUTUBE_READONLY_SCOPE,
  YOUTUBE_ANALYTICS_READONLY_SCOPE,
] as const;

const REQUIRED_GOOGLE_SCOPES = [
  "openid",
  YOUTUBE_READONLY_SCOPE,
  YOUTUBE_ANALYTICS_READONLY_SCOPE,
] as const;

const GOOGLE_TOKEN_ENDPOINT = "https://oauth2.googleapis.com/token";
const GOOGLE_REVOCATION_ENDPOINT = "https://oauth2.googleapis.com/revoke";
const ACCESS_TOKEN_EXPIRY_MARGIN_MS = 60_000;
const REFRESH_TIMEOUT_MS = 10_000;

const refreshTokenResponseSchema = z.object({
  access_token: z.string().min(1),
  expires_in: z.coerce.number().int().positive(),
  refresh_token: z.string().min(1).optional(),
  scope: z.string().min(1).optional(),
  token_type: z.string().min(1).optional(),
});

const tokenErrorSchema = z.object({
  error: z.string().min(1),
});

export type GoogleTokenInput = {
  providerAccountId: string;
  accessToken: string;
  refreshToken?: string | null;
  scope: string;
  tokenType?: string | null;
  expiresAt?: number | null;
};

export type GoogleConnectionStatus =
  | "connected"
  | "refreshed"
  | "reauth_required"
  | "refresh_failed"
  | "not_connected";

export type GoogleConnection = {
  status: GoogleConnectionStatus;
  expiresAt: Date | null;
  refreshed: boolean;
};

export type GoogleGrantTokens = {
  accessToken?: string | null;
  refreshToken?: string | null;
};

function normalizeScope(scope: string): string {
  return Array.from(new Set(scope.split(/\s+/).filter(Boolean))).join(" ");
}

function getEncryptionContext(providerAccountId: string): string {
  return `google:${providerAccountId}`;
}

function getCredentialExpiry(expiresAt: number | null | undefined): Date {
  if (typeof expiresAt === "number" && Number.isFinite(expiresAt) && expiresAt > 0) {
    return new Date(expiresAt * 1000);
  }

  return new Date(Date.now() + 60 * 60 * 1000);
}

function buildEncryptedCredential(tokens: GoogleTokenInput) {
  const accessToken = tokens.accessToken.trim();
  const scope = normalizeScope(tokens.scope);

  if (!accessToken) {
    throw new Error("Google access token is missing.");
  }

  if (!hasRequiredGoogleScopes(scope)) {
    throw new Error("Google grant is missing required read-only scopes.");
  }

  const context = getEncryptionContext(tokens.providerAccountId);
  const refreshToken = tokens.refreshToken?.trim();

  return {
    accessTokenEncrypted: encryptOAuthToken(accessToken, context),
    refreshTokenEncrypted: refreshToken ? encryptOAuthToken(refreshToken, context) : null,
    scope,
    tokenType: tokens.tokenType?.trim() || "Bearer",
    expiresAt: getCredentialExpiry(tokens.expiresAt),
  };
}

export function hasRequiredGoogleScopes(
  scope: string | null | undefined,
): scope is string {
  if (!scope) {
    return false;
  }

  const grantedScopes = new Set(scope.split(/\s+/).filter(Boolean));

  return REQUIRED_GOOGLE_SCOPES.every((requiredScope) => grantedScopes.has(requiredScope));
}

export function isGoogleEmailVerified(profile: unknown): boolean {
  if (!profile || typeof profile !== "object") {
    return false;
  }

  const value = (profile as { email_verified?: unknown }).email_verified;

  return value === true || value === "true";
}

export async function createGoogleAccountWithCredential(
  userId: string,
  tokens: GoogleTokenInput,
): Promise<string> {
  const encrypted = buildEncryptedCredential(tokens);
  const account = await getPrisma().account.create({
    data: {
      userId,
      provider: "google",
      providerAccountId: tokens.providerAccountId,
      credential: {
        create: encrypted,
      },
    },
    select: { id: true },
  });

  return account.id;
}

async function saveCredentialForAccount(
  accountId: string,
  tokens: GoogleTokenInput,
): Promise<void> {
  const encrypted = buildEncryptedCredential(tokens);
  const prisma = getPrisma();

  await prisma.oAuthCredential.upsert({
    where: { accountId },
    create: {
      accountId,
      accessTokenEncrypted: encrypted.accessTokenEncrypted,
      refreshTokenEncrypted: encrypted.refreshTokenEncrypted,
      scope: encrypted.scope,
      tokenType: encrypted.tokenType,
      expiresAt: encrypted.expiresAt,
    },
    update: {
      accessTokenEncrypted: encrypted.accessTokenEncrypted,
      scope: encrypted.scope,
      tokenType: encrypted.tokenType,
      expiresAt: encrypted.expiresAt,
      ...(encrypted.refreshTokenEncrypted
        ? { refreshTokenEncrypted: encrypted.refreshTokenEncrypted }
        : {}),
    },
  });
}

export async function saveExistingGoogleCredential(
  tokens: GoogleTokenInput,
): Promise<boolean> {
  const account = await getPrisma().account.findUnique({
    where: {
      provider_providerAccountId: {
        provider: "google",
        providerAccountId: tokens.providerAccountId,
      },
    },
    select: { id: true },
  });

  if (!account) {
    return false;
  }

  await saveCredentialForAccount(account.id, tokens);

  return true;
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
      signal: AbortSignal.timeout(REFRESH_TIMEOUT_MS),
    });

    if (!response.ok) {
      console.error("Google grant revocation returned a non-success status.");
    }
  } catch {
    console.error("Google grant revocation request failed.");
  }
}

export async function revokeGoogleGrantForTokens(
  tokens: GoogleGrantTokens,
): Promise<void> {
  const token = tokens.refreshToken?.trim() || tokens.accessToken?.trim();

  if (token) {
    await revokeGoogleGrant(token);
  }
}

export type GoogleAccessErrorCode =
  | "not_connected"
  | "reauth_required"
  | "refresh_failed"
  | "missing_scope";

export class GoogleAccessError extends Error {
  code: GoogleAccessErrorCode;

  constructor(code: GoogleAccessErrorCode, message: string) {
    super(message);
    this.name = "GoogleAccessError";
    this.code = code;
  }
}

export type GoogleAccess = {
  accessToken: string;
  scope: string;
  expiresAt: Date;
};

/**
 * Returns a decrypted, currently valid Google access token for the user.
 * Refreshes the token when it is close to expiry. Tokens never leave the server.
 */
export async function getValidGoogleAccessToken(userId: string): Promise<GoogleAccess> {
  const connection = await refreshGoogleCredentialIfNeeded(userId);

  if (connection.status === "not_connected") {
    throw new GoogleAccessError(
      "not_connected",
      "No Google credential is stored for this account. Sign in again to reconnect.",
    );
  }

  if (connection.status === "reauth_required") {
    throw new GoogleAccessError(
      "reauth_required",
      "Google access expired and could not be renewed. Sign out and sign in again.",
    );
  }

  if (connection.status === "refresh_failed") {
    throw new GoogleAccessError(
      "refresh_failed",
      "Google access could not be refreshed right now. Try again later.",
    );
  }

  const account = await getPrisma().account.findFirst({
    where: { userId, provider: "google" },
    select: {
      providerAccountId: true,
      credential: {
        select: {
          accessTokenEncrypted: true,
          scope: true,
          expiresAt: true,
        },
      },
    },
  });

  if (!account?.credential) {
    throw new GoogleAccessError(
      "not_connected",
      "No Google credential is stored for this account. Sign in again to reconnect.",
    );
  }

  if (!hasRequiredGoogleScopes(account.credential.scope)) {
    throw new GoogleAccessError(
      "missing_scope",
      "Google sign-in did not grant the required YouTube read-only scopes. Sign in again and allow both YouTube permissions.",
    );
  }

  try {
    const accessToken = decryptOAuthToken(
      account.credential.accessTokenEncrypted,
      getEncryptionContext(account.providerAccountId),
    );

    return {
      accessToken,
      scope: account.credential.scope,
      expiresAt: account.credential.expiresAt,
    };
  } catch {
    throw new GoogleAccessError(
      "reauth_required",
      "Stored Google access could not be read. Sign out and sign in again.",
    );
  }
}

export async function refreshGoogleCredentialIfNeeded(
  userId: string,
): Promise<GoogleConnection> {
  const prisma = getPrisma();
  const account = await prisma.account.findFirst({
    where: { userId, provider: "google" },
    select: {
      providerAccountId: true,
      credential: {
        select: {
          id: true,
          refreshTokenEncrypted: true,
          scope: true,
          tokenType: true,
          expiresAt: true,
        },
      },
    },
  });

  if (!account?.credential) {
    return { status: "not_connected", expiresAt: null, refreshed: false };
  }

  const credential = account.credential;
  const now = new Date();

  if (credential.expiresAt.getTime() > now.getTime() + ACCESS_TOKEN_EXPIRY_MARGIN_MS) {
    return { status: "connected", expiresAt: credential.expiresAt, refreshed: false };
  }

  if (!credential.refreshTokenEncrypted) {
    console.error("Google access expired and no refresh token is stored.");
    return { status: "reauth_required", expiresAt: credential.expiresAt, refreshed: false };
  }

  const context = getEncryptionContext(account.providerAccountId);
  let refreshToken: string;

  try {
    refreshToken = decryptOAuthToken(credential.refreshTokenEncrypted, context);
  } catch {
    console.error("Stored Google refresh token could not be decrypted.");
    return { status: "reauth_required", expiresAt: credential.expiresAt, refreshed: false };
  }

  const env = getServerEnv();
  let response: Response;

  try {
    response = await fetch(GOOGLE_TOKEN_ENDPOINT, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        client_id: env.GOOGLE_CLIENT_ID,
        client_secret: env.GOOGLE_CLIENT_SECRET,
        refresh_token: refreshToken,
        grant_type: "refresh_token",
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(REFRESH_TIMEOUT_MS),
    });
  } catch {
    console.error("Google token refresh request failed.");
    return { status: "refresh_failed", expiresAt: credential.expiresAt, refreshed: false };
  }

  const payload: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const parsedError = tokenErrorSchema.safeParse(payload);
    const errorCode = parsedError.success ? parsedError.data.error : "unknown_error";

    console.error("Google token refresh was rejected.", errorCode);

    return {
      status: errorCode === "invalid_grant" ? "reauth_required" : "refresh_failed",
      expiresAt: credential.expiresAt,
      refreshed: false,
    };
  }

  const parsed = refreshTokenResponseSchema.safeParse(payload);

  if (!parsed.success) {
    console.error("Google token refresh returned an invalid response.");
    return { status: "refresh_failed", expiresAt: credential.expiresAt, refreshed: false };
  }

  const scope = normalizeScope(parsed.data.scope ?? credential.scope);

  if (!hasRequiredGoogleScopes(scope)) {
    console.error("Google token refresh returned a grant without required read-only scopes.");
    return { status: "reauth_required", expiresAt: credential.expiresAt, refreshed: false };
  }

  const expiresAt = new Date(now.getTime() + parsed.data.expires_in * 1000);
  const accessTokenEncrypted = encryptOAuthToken(parsed.data.access_token, context);
  const refreshTokenEncrypted = parsed.data.refresh_token
    ? encryptOAuthToken(parsed.data.refresh_token, context)
    : null;

  await prisma.oAuthCredential.update({
    where: { id: credential.id },
    data: {
      accessTokenEncrypted,
      expiresAt,
      scope,
      tokenType: parsed.data.token_type?.trim() || credential.tokenType,
      ...(refreshTokenEncrypted ? { refreshTokenEncrypted } : {}),
    },
  });

  return { status: "refreshed", expiresAt, refreshed: true };
}
