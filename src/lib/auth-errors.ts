export const AUTH_ERROR_MESSAGES = {
  access_denied: "Google sign-in was cancelled.",
  config: "Google sign-in is not configured yet. Check the server environment.",
  invalid_state: "Your sign-in attempt expired. Please try again.",
  rate_limited: "Too many sign-in attempts. Wait a minute and try again.",
  youtube_scope_required: "YouTube read-only access is required to continue.",
  oauth_failed: "Google sign-in failed. Please try again.",
} as const;

export type AuthErrorCode = keyof typeof AUTH_ERROR_MESSAGES;

export function getAuthErrorMessage(value: string | string[] | undefined): string | null {
  if (typeof value !== "string") {
    return null;
  }

  if (Object.prototype.hasOwnProperty.call(AUTH_ERROR_MESSAGES, value)) {
    return AUTH_ERROR_MESSAGES[value as AuthErrorCode];
  }

  return null;
}
