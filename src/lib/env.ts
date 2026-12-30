import "server-only";

import { z } from "zod";

const appUrlSchema = z
  .string()
  .trim()
  .url("must be a valid URL")
  .refine((value) => {
    const url = new URL(value);
    return (
      (url.protocol === "http:" || url.protocol === "https:") &&
      url.pathname === "/" &&
      url.search === "" &&
      url.hash === ""
    );
  }, "must be a base URL without a path, query, or hash");

const tokenEncryptionKeySchema = z
  .string()
  .trim()
  .refine((value) => {
    if (!/^[A-Za-z0-9+/]+={0,2}$/.test(value)) {
      return false;
    }

    return Buffer.from(value, "base64").length === 32;
  }, "must be a standard base64-encoded 32-byte key");

const optionalCronSecretSchema = z.preprocess(
  (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
  z.string().trim().min(16, "must be at least 16 characters").optional(),
);

const serverEnvSchema = z.object({
  APP_URL: appUrlSchema,
  DATABASE_URL: z
    .string()
    .trim()
    .refine(
      (value) => value.startsWith("postgresql://") || value.startsWith("postgres://"),
      "must be a PostgreSQL connection string",
    ),
  GOOGLE_CLIENT_ID: z.string().trim().min(1, "is required"),
  GOOGLE_CLIENT_SECRET: z.string().trim().min(1, "is required"),
  AUTH_SECRET: z.string().min(32, "must be at least 32 characters"),
  TOKEN_ENCRYPTION_KEY: tokenEncryptionKeySchema,
  CRON_SECRET: optionalCronSecretSchema,
});

export type ServerEnv = {
  APP_URL: string;
  DATABASE_URL: string;
  GOOGLE_CLIENT_ID: string;
  GOOGLE_CLIENT_SECRET: string;
  AUTH_SECRET: string;
  TOKEN_ENCRYPTION_KEY: string;
  CRON_SECRET?: string;
};

let cachedEnv: ServerEnv | undefined;

export function getServerEnv(): ServerEnv {
  if (cachedEnv) {
    return cachedEnv;
  }

  const parsed = serverEnvSchema.safeParse(process.env);

  if (!parsed.success) {
    const names = Array.from(
      new Set(parsed.error.issues.map((issue) => String(issue.path[0] ?? "environment"))),
    );

    throw new Error(
      `Invalid server environment: ${names.join(", ")}. Check .env against .env.example.`,
    );
  }

  cachedEnv = {
    ...parsed.data,
    APP_URL: new URL(parsed.data.APP_URL).origin,
  };

  return cachedEnv;
}

export function isServerEnvConfigured(): boolean {
  try {
    getServerEnv();
    return true;
  } catch {
    return false;
  }
}
