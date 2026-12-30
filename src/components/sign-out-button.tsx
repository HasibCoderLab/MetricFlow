"use client";

import { useFormStatus } from "react-dom";

import { logoutAction } from "@/app/actions/auth";

import { LogOutIcon } from "./icons";

type SignOutButtonProps = {
  variant?: "sidebar" | "compact";
};

function SubmitButton({ variant }: SignOutButtonProps) {
  const { pending } = useFormStatus();
  const isCompact = variant === "compact";

  return (
    <button
      type="submit"
      disabled={pending}
      aria-label={pending ? "Signing out" : "Sign out"}
      className={
        isCompact
          ? "inline-flex items-center gap-2 rounded-lg border border-line bg-panel-raised px-3 py-2 text-xs font-medium text-muted transition hover:border-line-strong hover:text-ink disabled:cursor-wait disabled:opacity-70"
          : "flex w-full items-center gap-2.5 rounded-xl border border-line bg-panel-raised px-3.5 py-2.5 text-sm font-medium text-muted transition hover:border-line-strong hover:bg-[#141c25] hover:text-ink disabled:cursor-wait disabled:opacity-70"
      }
    >
      {pending ? (
        <svg
          className="size-4 animate-spin"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          focusable="false"
        >
          <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2.5" />
          <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      ) : (
        <LogOutIcon className="size-4" />
      )}
      <span>{pending ? "Signing out..." : "Sign out"}</span>
    </button>
  );
}

export function SignOutButton({ variant = "sidebar" }: SignOutButtonProps) {
  return (
    <form action={logoutAction} className={variant === "sidebar" ? "w-full" : undefined}>
      <SubmitButton variant={variant} />
    </form>
  );
}
