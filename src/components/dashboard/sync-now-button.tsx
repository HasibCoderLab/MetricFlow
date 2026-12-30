"use client";

import { useState } from "react";

import { useRouter } from "next/navigation";

import { AlertCircleIcon, CheckIcon, RefreshIcon } from "@/components/icons";

type SyncState =
  | { status: "idle"; message: null }
  | { status: "loading"; message: null }
  | { status: "success"; message: string }
  | { status: "error"; message: string };

type SyncApiResponse = {
  ok?: boolean;
  message?: string;
  error?: string;
};

type SyncNowButtonProps = {
  variant?: "primary" | "secondary";
  label?: string;
};

export function SyncNowButton({ variant = "primary", label = "Sync now" }: SyncNowButtonProps) {
  const router = useRouter();
  const [state, setState] = useState<SyncState>({ status: "idle", message: null });

  const handleSync = async () => {
    if (state.status === "loading") {
      return;
    }

    setState({ status: "loading", message: null });

    try {
      const response = await fetch("/api/youtube/sync", {
        method: "POST",
        headers: { Accept: "application/json" },
        cache: "no-store",
      });

      const payload = (await response.json().catch(() => null)) as SyncApiResponse | null;

      if (response.status === 401) {
        setState({
          status: "error",
          message: "Your session expired. Sign in again to sync.",
        });
        return;
      }

      if (response.ok && payload?.ok) {
        setState({
          status: "success",
          message: payload.message ?? "Sync completed.",
        });
        router.refresh();
        return;
      }

      setState({
        status: "error",
        message: payload?.error ?? payload?.message ?? "Sync failed. Try again.",
      });

      if (response.status !== 429) {
        router.refresh();
      }
    } catch {
      setState({
        status: "error",
        message: "Could not reach the server. Check the connection and try again.",
      });
    }
  };

  const buttonClass =
    variant === "primary"
      ? "inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-accent px-4 text-sm font-semibold text-accent-ink shadow-[0_12px_32px_-16px_rgba(180,240,106,0.75)] transition hover:bg-accent-strong disabled:cursor-wait disabled:opacity-70"
      : "inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-line bg-panel-raised px-3.5 text-xs font-medium text-ink transition hover:border-line-strong hover:text-accent-strong disabled:cursor-wait disabled:opacity-60";

  const isLoading = state.status === "loading";

  return (
    <div className="min-w-0">
      <button type="button" onClick={handleSync} disabled={isLoading} className={buttonClass}>
        <RefreshIcon className={`size-4 ${isLoading ? "animate-spin" : ""}`} />
        <span>{isLoading ? "Syncing..." : label}</span>
      </button>

      {state.status === "success" ? (
        <p
          role="status"
          className="mt-2 flex items-start gap-1.5 text-xs leading-5 text-success"
        >
          <CheckIcon className="mt-0.5 size-3.5 shrink-0" />
          <span>{state.message}</span>
        </p>
      ) : null}

      {state.status === "error" ? (
        <p
          role="alert"
          className="mt-2 flex items-start gap-1.5 text-xs leading-5 text-danger"
        >
          <AlertCircleIcon className="mt-0.5 size-3.5 shrink-0" />
          <span>{state.message}</span>
        </p>
      ) : null}
    </div>
  );
}
