"use server";

import { headers } from "next/headers";
import { unstable_rethrow } from "next/navigation";

import { AuthError } from "next-auth";

import { signIn, signOut } from "@/auth";
import { AUTH_ERROR_MESSAGES, getAuthErrorMessage } from "@/lib/auth-errors";
import { checkRateLimit, getClientIdentifier } from "@/lib/rate-limit";

export type LoginActionState = {
  error: string | null;
};

export async function loginWithGoogle(): Promise<LoginActionState> {
  const requestHeaders = await headers();
  const rateLimit = checkRateLimit(
    `google-signin:${getClientIdentifier(requestHeaders)}`,
    { limit: 20, windowMs: 60_000 },
  );

  if (!rateLimit.allowed) {
    return { error: AUTH_ERROR_MESSAGES.RateLimited };
  }

  try {
    await signIn("google", { redirectTo: "/dashboard?welcome=1" });
    return { error: null };
  } catch (error) {
    unstable_rethrow(error);

    if (error instanceof AuthError) {
      return {
        error: getAuthErrorMessage(error.type) ?? AUTH_ERROR_MESSAGES.Default,
      };
    }

    console.error(
      "Google sign-in could not start.",
      error instanceof Error ? error.name : "UnknownError",
    );

    return {
      error:
        error instanceof Error && error.message.startsWith("Invalid server environment")
          ? AUTH_ERROR_MESSAGES.Configuration
          : AUTH_ERROR_MESSAGES.Default,
    };
  }
}

export async function logoutAction(): Promise<void> {
  await signOut({ redirectTo: "/" });
}
