"use client";

import { useActionState } from "react";

import {
  loginWithGoogle,
  type LoginActionState,
} from "@/app/actions/auth";
import { AlertCircleIcon, ArrowRightIcon, GoogleIcon } from "@/components/icons";

const initialState: LoginActionState = { error: null };

export function GoogleSignInButton({ disabled = false }: { disabled?: boolean }) {
  const [state, formAction, pending] = useActionState(loginWithGoogle, initialState);
  const isDisabled = disabled || pending;

  return (
    <div>
      <form action={formAction}>
        <button
          type="submit"
          disabled={isDisabled}
          className="group inline-flex h-12 w-full items-center justify-center gap-2.5 rounded-xl bg-[#f2f5f8] px-5 text-sm font-semibold text-[#0a0c0f] shadow-[0_16px_44px_-18px_rgba(255,255,255,0.4)] transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-60 disabled:shadow-none"
        >
          {pending ? (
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
          ) : (
            <GoogleIcon className="size-[18px]" />
          )}
          <span>
            {pending
              ? "Connecting to Google..."
              : disabled
                ? "Sign-in unavailable"
                : "Continue with Google"}
          </span>
          {!pending && !disabled ? (
            <ArrowRightIcon className="size-4 transition group-hover:translate-x-0.5" />
          ) : null}
        </button>
      </form>

      {state.error ? (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2.5 rounded-xl border border-danger/25 bg-danger/10 px-3.5 py-3 text-xs leading-5 text-[#ffc9c9]"
        >
          <AlertCircleIcon className="mt-0.5 size-4 shrink-0" />
          <p>{state.error}</p>
        </div>
      ) : null}
    </div>
  );
}
