export default function DashboardLoading() {
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">Loading dashboard...</span>

      <div aria-hidden="true" className="animate-pulse space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="h-3 w-20 rounded-full bg-slate-200" />
            <div className="mt-4 h-4 w-72 max-w-full rounded-full bg-slate-100" />
          </div>
          <div className="h-10 w-28 rounded-xl bg-slate-200" />
        </div>

        <div className="rounded-2xl border border-border bg-surface p-6">
          <div className="flex items-center gap-4">
            <div className="size-16 rounded-2xl bg-slate-200" />
            <div className="space-y-2">
              <div className="h-6 w-48 max-w-full rounded-lg bg-slate-200" />
              <div className="h-3 w-64 max-w-full rounded-full bg-slate-100" />
            </div>
          </div>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <div className="h-28 rounded-2xl border border-border bg-slate-50" />
            <div className="h-28 rounded-2xl border border-border bg-slate-50" />
            <div className="h-28 rounded-2xl border border-border bg-slate-50" />
          </div>
        </div>

        <div className="h-24 rounded-2xl border border-border bg-surface" />

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="h-28 rounded-2xl border border-border bg-surface" />
          <div className="h-28 rounded-2xl border border-border bg-surface" />
          <div className="h-28 rounded-2xl border border-border bg-surface" />
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="h-80 rounded-2xl border border-border bg-surface lg:col-span-2" />
          <div className="h-80 rounded-2xl border border-border bg-surface" />
          <div className="h-80 rounded-2xl border border-border bg-surface" />
        </div>
      </div>
    </div>
  );
}
