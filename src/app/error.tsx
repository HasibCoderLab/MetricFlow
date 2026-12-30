"use client";

import { useEffect } from "react";

import { AlertCircleIcon } from "@/components/icons";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Application error.", error.digest ?? error.name);
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-5 py-16 text-text">
      <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-7 text-center shadow-sm">
        <div className="mx-auto flex size-12 items-center justify-center rounded-2xl border border-danger/20 bg-danger-light text-danger">
          <AlertCircleIcon className="size-5" />
        </div>
        <h1 className="mt-5 text-xl font-semibold tracking-[-0.025em] text-text">
          Something went wrong
        </h1>
        <p className="mt-2 text-sm leading-6 text-text-muted">
          MetricFlow could not load this view. Try again. If the problem continues,
          check the server logs and environment configuration.
        </p>
        <button
          type="button"
          onClick={reset}
          className="mt-6 inline-flex h-11 items-center justify-center rounded-xl bg-primary px-5 text-sm font-semibold text-primary-ink transition hover:bg-primary-hover"
        >
          Try again
        </button>
      </div>
    </div>
  );
}
