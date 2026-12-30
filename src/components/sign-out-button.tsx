"use client";

import { useEffect, useState } from "react";

import { useFormStatus } from "react-dom";

import { logoutAction } from "@/app/actions/auth";
import { LogOutIcon, XIcon } from "./icons";

type SignOutButtonProps = {
  variant?: "sidebar" | "compact";
};

const buttonClasses = (isCompact: boolean, extraClasses = "") =>
  [
    "inline-flex items-center gap-2 font-medium text-text-muted transition hover:border-border-strong hover:bg-surface-hover hover:text-text disabled:cursor-wait disabled:opacity-70",
    isCompact
      ? "rounded-lg border border-border bg-surface px-3 py-2 text-xs"
      : "w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm",
    extraClasses,
  ]
    .filter(Boolean)
    .join(" ");

function SubmitButton({
  variant,
  onCancel,
}: SignOutButtonProps & { onCancel?: () => void }) {
  const { pending } = useFormStatus();
  const isCompact = variant === "compact";

  if (pending) {
    return (
      <button
        type="button"
        disabled
        aria-label="Signing out"
        className={buttonClasses(
          isCompact,
          "w-full cursor-wait bg-surface opacity-70",
        )}
      >
        <svg
          className="size-4 animate-spin"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          focusable="false"
        >
          <circle
            cx="12"
            cy="12"
            r="9"
            stroke="currentColor"
            strokeOpacity="0.25"
            strokeWidth="2.5"
          />
          <path
            d="M21 12a9 9 0 0 0-9-9"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </svg>
        <span>Signing out...</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      className={buttonClasses(isCompact)}
      onClick={onCancel}
    >
      <LogOutIcon className="size-4" />
      <span>Sign out</span>
    </button>
  );
}

export function SignOutButton({ variant = "sidebar" }: SignOutButtonProps) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const handleOpen = () => setOpen(true);

  const handleClose = () => setOpen(false);

  const handleOverlayClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) {
      setOpen(false);
    }
  };

  return (
    <>
      <form id="sign-out-form" action={logoutAction}>
        <SubmitButton variant={variant} onCancel={handleOpen} />
      </form>

      {open ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="sign-out-title"
          onClick={handleOverlayClick}
        >
          <div
            className="w-full max-w-sm animate-[pop-in_180ms_ease-out] rounded-2xl border border-border bg-surface p-6 shadow-xl"
          >
            <div className="flex items-start justify-between gap-4">
              <span className="flex size-10 items-center justify-center rounded-xl border border-danger/20 bg-danger-light text-danger">
                <LogOutIcon className="size-5" />
              </span>
              <button
                type="button"
                onClick={handleClose}
                aria-label="Close dialog"
                className="rounded-lg p-1.5 text-text-subtle transition hover:bg-surface-hover hover:text-text"
              >
                <XIcon className="size-4" />
              </button>
            </div>

            <h2
              id="sign-out-title"
              className="mt-4 text-lg font-semibold tracking-[-0.02em] text-text"
            >
              Sign out of MetricFlow?
            </h2>
            <p className="mt-2 text-sm leading-6 text-text-muted">
              You will be signed out and sent back to the home page. Sign in again to
              open your dashboard.
            </p>

            <div className="mt-6 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={handleClose}
                className="inline-flex h-11 items-center justify-center rounded-xl border border-border bg-surface text-sm font-medium text-text transition hover:bg-surface-hover"
              >
                No
              </button>
              <button
                type="submit"
                form="sign-out-form"
                className="inline-flex h-11 items-center justify-center rounded-xl bg-primary text-sm font-semibold text-primary-ink transition hover:bg-primary-hover"
              >
                Yes
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
