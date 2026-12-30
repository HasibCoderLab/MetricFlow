export default function DashboardLoading() {
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">Loading dashboard...</span>

      <div aria-hidden="true" className="animate-pulse">
        <div className="h-3 w-20 rounded-full bg-panel-raised" />
        <div className="mt-5 h-9 w-64 max-w-full rounded-xl bg-panel-raised" />
        <div className="mt-4 h-4 w-full max-w-xl rounded-full bg-panel" />
        <div className="mt-2 h-4 w-3/4 max-w-md rounded-full bg-panel" />

        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <div className="h-[280px] rounded-2xl border border-line bg-panel/60" />
          <div className="h-[280px] rounded-2xl border border-line bg-panel/60" />
        </div>

        <div className="mt-4 h-[300px] rounded-2xl border border-line bg-panel/50" />
      </div>
    </div>
  );
}
