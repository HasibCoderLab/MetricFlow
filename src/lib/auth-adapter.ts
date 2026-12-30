import "server-only";

import { createHash } from "node:crypto";

import type {
  Adapter,
  AdapterAccount,
  AdapterSession,
  AdapterUser,
} from "next-auth/adapters";

import type { User } from "@/generated/prisma/client";

import { createGoogleAccountWithCredential } from "./google-credentials";
import { getPrisma } from "./prisma";

type AdapterSessionWithMetadata = AdapterSession & {
  createdAt?: Date;
};

type AdapterUserRecord = Pick<
  User,
  "id" | "name" | "email" | "emailVerified" | "image"
>;

const userSelect = {
  id: true,
  name: true,
  email: true,
  emailVerified: true,
  image: true,
} as const;

const sessionSelect = {
  userId: true,
  expiresAt: true,
  createdAt: true,
} as const;

function hashSessionToken(sessionToken: string): string {
  return createHash("sha256").update(sessionToken).digest("base64url");
}

function toAdapterUser(user: AdapterUserRecord): AdapterUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    emailVerified: user.emailVerified,
    image: user.image,
  };
}

function toSessionWithMetadata(
  sessionToken: string,
  session: { userId: string; expiresAt: Date; createdAt: Date },
): AdapterSessionWithMetadata {
  return {
    sessionToken,
    userId: session.userId,
    expires: session.expiresAt,
    createdAt: session.createdAt,
  };
}

function normalizeDate(value: Date | string | null | undefined): Date | null {
  if (!value) {
    return null;
  }

  return value instanceof Date ? value : new Date(value);
}

/**
 * Auth.js database adapter for MetricFlow.
 *
 * - Google access and refresh tokens are encrypted into OAuthCredential.
 * - The Account model keeps identity fields only, never raw Google tokens.
 * - The browser holds the session token. The Session table stores only its SHA-256 hash.
 */
export function createAuthAdapter(): Adapter {
  const prisma = getPrisma();

  return {
    async createUser(user) {
      if (!user.email) {
        throw new Error("Cannot create a user without an email address.");
      }

      const created = await prisma.user.create({
        data: {
          name: user.name ?? null,
          email: user.email,
          emailVerified: normalizeDate(user.emailVerified) ?? new Date(),
          image: user.image ?? null,
        },
        select: userSelect,
      });

      return toAdapterUser(created);
    },

    async getUser(id) {
      const user = await prisma.user.findUnique({
        where: { id },
        select: userSelect,
      });

      return user ? toAdapterUser(user) : null;
    },

    async getUserByEmail(email) {
      const user = await prisma.user.findUnique({
        where: { email },
        select: userSelect,
      });

      return user ? toAdapterUser(user) : null;
    },

    async getUserByAccount({ provider, providerAccountId }) {
      const account = await prisma.account.findUnique({
        where: {
          provider_providerAccountId: { provider, providerAccountId },
        },
        select: { user: { select: userSelect } },
      });

      return account ? toAdapterUser(account.user) : null;
    },

    async updateUser(user) {
      const data: {
        name?: string | null;
        email?: string;
        emailVerified?: Date | null;
        image?: string | null;
      } = {};

      if (user.name !== undefined) {
        data.name = user.name;
      }

      if (user.email !== undefined) {
        data.email = user.email;
      }

      if (user.emailVerified !== undefined) {
        data.emailVerified = normalizeDate(user.emailVerified);
      }

      if (user.image !== undefined) {
        data.image = user.image;
      }

      const updated = await prisma.user.update({
        where: { id: user.id },
        data,
        select: userSelect,
      });

      return toAdapterUser(updated);
    },

    async deleteUser(userId) {
      await prisma.user.deleteMany({ where: { id: userId } });
    },

    async linkAccount(account) {
      if (
        account.provider !== "google" ||
        (account.type !== "oidc" && account.type !== "oauth")
      ) {
        throw new Error("Only Google accounts are supported.");
      }

      if (!account.access_token) {
        throw new Error("Google account is missing an access token.");
      }

      const accountId = await createGoogleAccountWithCredential(account.userId, {
        providerAccountId: account.providerAccountId,
        accessToken: account.access_token,
        refreshToken: account.refresh_token,
        scope: account.scope ?? "",
        tokenType: account.token_type,
        expiresAt: account.expires_at,
      });

      return { ...account, id: accountId } satisfies AdapterAccount;
    },

    async unlinkAccount({ provider, providerAccountId }) {
      await prisma.account.deleteMany({
        where: { provider, providerAccountId },
      });
    },

    async createSession({ sessionToken, userId, expires }) {
      const tokenHash = hashSessionToken(sessionToken);
      const now = new Date();
      const [, session] = await prisma.$transaction([
        prisma.session.deleteMany({
          where: { userId, expiresAt: { lte: now } },
        }),
        prisma.session.create({
          data: { userId, tokenHash, expiresAt: expires },
          select: sessionSelect,
        }),
      ]);

      return toSessionWithMetadata(sessionToken, session);
    },

    async getSessionAndUser(sessionToken) {
      const session = await prisma.session.findUnique({
        where: { tokenHash: hashSessionToken(sessionToken) },
        select: {
          ...sessionSelect,
          user: { select: userSelect },
        },
      });

      if (!session) {
        return null;
      }

      return {
        session: toSessionWithMetadata(sessionToken, session),
        user: toAdapterUser(session.user),
      };
    },

    async updateSession({ sessionToken, expires }) {
      const tokenHash = hashSessionToken(sessionToken);
      const [, session] = await prisma.$transaction([
        prisma.session.updateMany({
          where: { tokenHash },
          data: expires ? { expiresAt: expires } : {},
        }),
        prisma.session.findUnique({
          where: { tokenHash },
          select: sessionSelect,
        }),
      ]);

      return session ? toSessionWithMetadata(sessionToken, session) : null;
    },

    async deleteSession(sessionToken) {
      await prisma.session.deleteMany({
        where: { tokenHash: hashSessionToken(sessionToken) },
      });
    },
  };
}
