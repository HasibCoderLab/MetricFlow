export default function LoginLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-screen items-center justify-center bg-background px-5"
    >
      <span className="sr-only">Loading sign-in...</span>

      <div
        aria-hidden="true"
        className="w-full max-w-md animate-pulse rounded-2xl border border-border bg-surface p-8"
      >
        <div className="size-11 rounded-2xl bg-slate-200" />
        <div className="mt-6 h-3 w-24 rounded-full bg-slate-200" />
        <div className="mt-4 h-8 w-56 max-w-full rounded-xl bg-slate-200" />
        <div className="mt-3 h-4 w-full rounded-full bg-slate-100" />
        <div className="mt-2 h-4 w-4/5 rounded-full bg-slate-100" />
        <div className="mt-7 h-12 w-full rounded-xl bg-slate-200" />
      </div>
    </div>
  );
}
