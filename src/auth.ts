import "server-only";

import NextAuth, { type NextAuthConfig } from "next-auth";
import Google from "next-auth/providers/google";

import { createAuthAdapter } from "@/lib/auth-adapter";
import { getServerEnv } from "@/lib/env";
import {
  GOOGLE_SCOPES,
  hasRequiredGoogleScopes,
  isGoogleEmailVerified,
  revokeGoogleGrantForTokens,
  saveExistingGoogleCredential,
} from "@/lib/google-credentials";

const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;
const SESSION_UPDATE_AGE_SECONDS = 60 * 60 * 24;

function getAuthConfig(): NextAuthConfig {
  const env = getServerEnv();

  // APP_URL is the single source of truth for the public origin.
  // Auth.js reads AUTH_URL when it builds callback URLs and secure cookies.
  process.env.AUTH_URL = env.APP_URL;

  return {
    adapter: createAuthAdapter(),
    secret: env.AUTH_SECRET,
    trustHost: true,
    useSecureCookies: env.APP_URL.startsWith("https://"),
    session: {
      strategy: "database",
      maxAge: SESSION_MAX_AGE_SECONDS,
      updateAge: SESSION_UPDATE_AGE_SECONDS,
    },
    providers: [
      Google({
        clientId: env.GOOGLE_CLIENT_ID,
        clientSecret: env.GOOGLE_CLIENT_SECRET,
        checks: ["pkce", "state", "nonce"],
        authorization: {
          params: {
            scope: GOOGLE_SCOPES.join(" "),
            access_type: "offline",
            prompt: "consent",
            include_granted_scopes: "true",
          },
        },
      }),
    ],
    pages: {
      signIn: "/login",
      error: "/login",
    },
    callbacks: {
      async signIn({ account, profile }) {
        if (!account || account.provider !== "google") {
          return false;
        }

        const grantTokens = {
          accessToken: account.access_token,
          refreshToken: account.refresh_token,
        };

        if (!account.providerAccountId || !account.access_token) {
          await revokeGoogleGrantForTokens(grantTokens);
          return "/login?error=OAuthCallbackError";
        }

        if (!hasRequiredGoogleScopes(account.scope)) {
          await revokeGoogleGrantForTokens(grantTokens);
          return "/login?error=YouTubeScopeRequired";
        }

        if (!isGoogleEmailVerified(profile)) {
          await revokeGoogleGrantForTokens(grantTokens);
          return "/login?error=EmailNotVerified";
        }

        try {
          // Existing accounts skip linkAccount on later sign-ins, so refresh
          // the encrypted credential here. New accounts are saved by the adapter.
          await saveExistingGoogleCredential({
            providerAccountId: account.providerAccountId,
            accessToken: account.access_token,
            refreshToken: account.refresh_token,
            scope: account.scope,
            tokenType: account.token_type,
            expiresAt: account.expires_at,
          });
        } catch (error) {
          console.error(
            "Unable to update Google credential during sign-in.",
            error instanceof Error ? error.name : "UnknownError",
          );
          await revokeGoogleGrantForTokens(grantTokens);
          return "/login?error=Default";
        }

        return true;
      },

      async session({ session, user }) {
        session.user.id = user.id;

        // The adapter adds createdAt at runtime. Do not expose the raw session token.
        const sessionWithMetadata = session as unknown as { createdAt?: unknown };
        const createdAt = sessionWithMetadata.createdAt;

        session.createdAt =
          createdAt instanceof Date
            ? createdAt.toISOString()
            : typeof createdAt === "string"
              ? createdAt
              : new Date().toISOString();

        return session;
      },

      async redirect({ url, baseUrl }) {
        let baseOrigin: string;

        try {
          baseOrigin = new URL(baseUrl).origin;
        } catch {
          return "/";
        }

        if (url.startsWith("/") && !url.startsWith("//")) {
          return `${baseOrigin}${url}`;
        }

        try {
          const target = new URL(url);

          return target.origin === baseOrigin ? target.toString() : `${baseOrigin}/`;
        } catch {
          return `${baseOrigin}/`;
        }
      },
    },
  };
}

export const { handlers, auth, signIn, signOut } = NextAuth(getAuthConfig);
