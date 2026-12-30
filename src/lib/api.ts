import "server-only";

import { createHash, timingSafeEqual } from "node:crypto";

import { getServerEnv } from "@/lib/env";

export function jsonError(
  status: number,
  error: string,
  options?: { code?: string; headers?: Record<string, string> },
): Response {
  return Response.json(
    { ok: false, error, ...(options?.code ? { code: options.code } : {}) },
    {
      status,
      headers: {
        "Cache-Control": "no-store",
        ...options?.headers,
      },
    },
  );
}

export function isAllowedRequestOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");

  if (!origin) {
    return true;
  }

  try {
    return new URL(origin).origin === new URL(getServerEnv().APP_URL).origin;
  } catch {
    return false;
  }
}

export function safeStringEqual(a: string, b: string): boolean {
  const aHash = createHash("sha256").update(a).digest();
  const bHash = createHash("sha256").update(b).digest();

  return timingSafeEqual(aHash, bHash);
}
