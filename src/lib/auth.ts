import "server-only";

import { cache } from "react";

import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { isServerEnvConfigured } from "@/lib/env";
import { getPrisma } from "@/lib/prisma";

const SESSION_TTL_MS = 60 * 60 * 24 * 30 * 1000;

export type CurrentUser = {
  id: string;
  name: string | null;
  email: string;
  image: string | null;
  youtubeScopes: string[];
  sessionCreatedAt: Date;
  sessionExpiresAt: Date;
};

export function isAuthConfigured(): boolean {
  return isServerEnvConfigured();
}

export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  if (!isServerEnvConfigured()) {
    return null;
  }

  const session = await auth();

  if (!session?.user?.id || !session.user.email) {
    return null;
  }

  const account = await getPrisma().account.findFirst({
    where: { userId: session.user.id, provider: "google" },
    select: {
      credential: {
        select: { scope: true },
      },
    },
  });

  const youtubeScopes = account?.credential
    ? Array.from(new Set(account.credential.scope.split(/\s+/).filter(Boolean)))
    : [];

  const sessionExpiresAt = new Date(session.expires);
  const sessionCreatedAt = session.createdAt
    ? new Date(session.createdAt)
    : new Date(sessionExpiresAt.getTime() - SESSION_TTL_MS);

  return {
    id: session.user.id,
    name: session.user.name ?? null,
    email: session.user.email,
    image: session.user.image ?? null,
    youtubeScopes,
    sessionCreatedAt,
    sessionExpiresAt,
  };
});

export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  return user;
}
