export const AUTH_ERROR_MESSAGES = {
  Configuration:
    "Google sign-in is not configured correctly yet. Check the server environment.",
  AccessDenied: "Google sign-in was cancelled or access was denied.",
  OAuthAccountNotLinked:
    "An account with this email already exists. Sign in with the method linked to that account.",
  OAuthCallbackError: "Google sign-in could not be completed. Please try again.",
  OAuthSignInError: "Google sign-in could not be started. Please try again.",
  OAuthProfileParseError:
    "Google did not return the profile details MetricFlow needs. Please try again.",
  CallbackRouteError: "Google sign-in could not be completed. Please try again.",
  InvalidCheck: "Your sign-in attempt expired. Please try again.",
  YouTubeScopeRequired:
    "YouTube read-only access is required. Select both YouTube permissions and try again.",
  EmailNotVerified: "Your Google email address must be verified to sign in.",
  RateLimited: "Too many sign-in attempts. Wait a minute and try again.",
  Default: "Google sign-in could not be completed. Please try again.",
} as const;

export type AuthErrorCode = keyof typeof AUTH_ERROR_MESSAGES;

export function getAuthErrorMessage(
  value: string | string[] | undefined,
): string | null {
  if (typeof value !== "string" || !value) {
    return null;
  }

  if (Object.prototype.hasOwnProperty.call(AUTH_ERROR_MESSAGES, value)) {
    return AUTH_ERROR_MESSAGES[value as AuthErrorCode];
  }

  return AUTH_ERROR_MESSAGES.Default;
}
