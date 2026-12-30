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
    <div className="flex min-h-screen items-center justify-center bg-canvas px-5 py-16 text-ink">
      <div className="w-full max-w-md rounded-3xl border border-line bg-panel p-7 text-center shadow-2xl shadow-black/30">
        <div className="mx-auto flex size-12 items-center justify-center rounded-2xl border border-danger/20 bg-danger/10 text-danger">
          <AlertCircleIcon className="size-5" />
        </div>
        <h1 className="mt-5 text-xl font-semibold tracking-[-0.025em] text-ink">
          Something went wrong
        </h1>
        <p className="mt-2 text-sm leading-6 text-muted">
          MetricFlow could not load this view. Try again. If the problem continues,
          check the server logs and environment configuration.
        </p>
        <button
          type="button"
          onClick={reset}
          className="mt-6 inline-flex h-11 items-center justify-center rounded-xl bg-accent px-5 text-sm font-semibold text-accent-ink transition hover:bg-accent-strong"
        >
          Try again
        </button>
      </div>
    </div>
  );
}
