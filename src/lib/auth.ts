import "server-only";

import { createHash, randomBytes } from "node:crypto";
import { cache } from "react";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { encryptOAuthToken } from "./crypto";
import { getServerEnv } from "./env";
import type { GoogleIdentity, GoogleTokenResponse } from "./google-oauth";
import { getPrisma } from "./prisma";

export const SESSION_COOKIE_NAME = "metricflow_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30;
const SESSION_TTL_MS = SESSION_TTL_SECONDS * 1000;
const SESSION_TOKEN_MAX_LENGTH = 256;

export type CurrentUser = {
  id: string;
  name: string | null;
  email: string;
  youtubeScopes: string[];
  sessionCreatedAt: Date;
  sessionExpiresAt: Date;
};

export function getSessionCookieOptions(secure: boolean) {
  return {
    httpOnly: true,
    secure,
    sameSite: "lax" as const,
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  };
}

function hashSessionToken(token: string): string {
  return createHash("sha256").update(token).digest("base64url");
}

function generateSessionToken(): string {
  return randomBytes(32).toString("base64url");
}

export async function createGoogleSession(
  identity: GoogleIdentity,
  tokens: GoogleTokenResponse,
): Promise<{ token: string; expiresAt: Date }> {
  const prisma = getPrisma();
  const now = new Date();
  const sessionToken = generateSessionToken();
  const tokenHash = hashSessionToken(sessionToken);
  const sessionExpiresAt = new Date(now.getTime() + SESSION_TTL_MS);
  const tokenContext = `google:${identity.sub}`;
  const accessTokenEncrypted = encryptOAuthToken(tokens.access_token, tokenContext);
  const refreshTokenEncrypted = tokens.refresh_token
    ? encryptOAuthToken(tokens.refresh_token, tokenContext)
    : null;
  const credentialExpiresAt = new Date(now.getTime() + tokens.expires_in * 1000);

  await prisma.$transaction(async (tx) => {
    const existingAccount = await tx.account.findUnique({
      where: {
        provider_providerAccountId: {
          provider: "google",
          providerAccountId: identity.sub,
        },
      },
      select: { userId: true },
    });

    let userId: string;

    if (existingAccount) {
      userId = existingAccount.userId;

      await tx.user.update({
        where: { id: userId },
        data: {
          name: identity.name,
          email: identity.email,
          emailVerified: now,
          image: identity.image,
        },
      });
    } else {
      const user = await tx.user.upsert({
        where: { email: identity.email },
        create: {
          email: identity.email,
          name: identity.name,
          emailVerified: now,
          image: identity.image,
        },
        update: {
          name: identity.name,
          emailVerified: now,
          image: identity.image,
        },
      });

      userId = user.id;
    }

    const account = await tx.account.upsert({
      where: {
        provider_providerAccountId: {
          provider: "google",
          providerAccountId: identity.sub,
        },
      },
      create: {
        userId,
        provider: "google",
        providerAccountId: identity.sub,
      },
      update: {},
      select: { id: true },
    });

    await tx.oAuthCredential.upsert({
      where: { accountId: account.id },
      create: {
        accountId: account.id,
        accessTokenEncrypted,
        refreshTokenEncrypted,
        scope: tokens.scope,
        tokenType: tokens.token_type,
        expiresAt: credentialExpiresAt,
      },
      update: {
        accessTokenEncrypted,
        scope: tokens.scope,
        tokenType: tokens.token_type,
        expiresAt: credentialExpiresAt,
        ...(refreshTokenEncrypted ? { refreshTokenEncrypted } : {}),
      },
    });

    await tx.session.deleteMany({
      where: {
        userId,
        expiresAt: { lte: now },
      },
    });

    await tx.session.create({
      data: {
        userId,
        tokenHash,
        expiresAt: sessionExpiresAt,
      },
    });
  });

  return { token: sessionToken, expiresAt: sessionExpiresAt };
}

export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (!sessionToken || sessionToken.length > SESSION_TOKEN_MAX_LENGTH) {
    return null;
  }

  const session = await getPrisma().session.findUnique({
    where: { tokenHash: hashSessionToken(sessionToken) },
    select: {
      createdAt: true,
      expiresAt: true,
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          accounts: {
            where: { provider: "google" },
            take: 1,
            select: {
              credential: {
                select: { scope: true },
              },
            },
          },
        },
      },
    },
  });

  if (!session || session.expiresAt.getTime() <= Date.now()) {
    return null;
  }

  const credential = session.user.accounts[0]?.credential ?? null;
  const youtubeScopes = credential
    ? Array.from(new Set(credential.scope.split(/\s+/).filter(Boolean)))
    : [];

  return {
    id: session.user.id,
    name: session.user.name,
    email: session.user.email,
    youtubeScopes,
    sessionCreatedAt: session.createdAt,
    sessionExpiresAt: session.expiresAt,
  };
});

export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/");
  }

  return user;
}

export async function destroyCurrentSession(): Promise<void> {
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (sessionToken) {
    await getPrisma().session.deleteMany({
      where: { tokenHash: hashSessionToken(sessionToken) },
    });
  }

  const secure = getServerEnv().APP_URL.startsWith("https://");

  cookieStore.set(SESSION_COOKIE_NAME, "", {
    ...getSessionCookieOptions(secure),
    maxAge: 0,
  });
}
