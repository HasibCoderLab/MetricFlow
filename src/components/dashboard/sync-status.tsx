import { AlertCircleIcon, CheckIcon, InfoIcon } from "@/components/icons";
import { SectionHeading } from "@/components/dashboard/section-heading";
import { SyncNowButton } from "@/components/dashboard/sync-now-button";
import { SignOutButton } from "@/components/sign-out-button";
import { formatDateTimeUTC } from "@/lib/format";
import type { ConnectionState, SyncHistoryItem } from "@/lib/youtube/data";

type SyncStatusProps = {
  connection: ConnectionState;
  history: SyncHistoryItem[];
};

function statusLabel(status: ConnectionState["status"]): string {
  switch (status) {
    case "connected":
      return "Connected";
    case "needs_reauth":
      return "Reconnect required";
    case "error":
      return "Last sync failed";
    default:
      return "Not connected";
  }
}

function historyStatusClass(status: string): string {
  if (status === "success") {
    return "border-success/20 bg-success-light text-success";
  }

  if (status === "partial") {
    return "border-warning/25 bg-warning-light text-warning";
  }

  if (status === "failed") {
    return "border-danger/25 bg-danger-light text-danger";
  }

  return "border-border bg-surface-hover text-text-muted";
}

function historyStatusLabel(status: string): string {
  switch (status) {
    case "success":
      return "Success";
    case "partial":
      return "Partial";
    case "failed":
      return "Failed";
    case "running":
      return "Running";
    default:
      return status;
  }
}

function triggerLabel(trigger: string): string {
  if (trigger === "manual") {
    return "Manual";
  }

  if (trigger === "cron") {
    return "Scheduled";
  }

  return trigger;
}

export function SyncStatus({ connection, history }: SyncStatusProps) {
  const isHealthy = connection.status === "connected";
  const isProblem = connection.status === "needs_reauth" || connection.status === "error";

  return (
    <section
      aria-labelledby="sync-status-heading"
      className="rounded-2xl border border-border bg-surface p-5 sm:p-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <SectionHeading
          id="sync-status-heading"
          title="Synchronization Status"
          subtitle="Manual syncs and scheduled Vercel Cron runs"
        />
        <SyncNowButton variant="secondary" />
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-border bg-background/50 p-4">
          <p className="text-xs text-text-muted">Connection</p>
          <p
            className={`mt-1.5 inline-flex items-center gap-1.5 text-sm font-medium ${
              isHealthy
                ? "text-success"
                : isProblem
                  ? "text-warning"
                  : "text-text-muted"
            }`}
          >
            {isHealthy ? <CheckIcon className="size-3.5" /> : <AlertCircleIcon className="size-3.5" />}
            {statusLabel(connection.status)}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-background/50 p-4">
          <p className="text-xs text-text-muted">Last successful sync</p>
          <p className="mt-1.5 text-sm font-medium text-text">
            {connection.lastSyncedAt
              ? formatDateTimeUTC(connection.lastSyncedAt)
              : "Not synced yet"}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-background/50 p-4">
          <p className="text-xs text-text-muted">Last sync result</p>
          <p className="mt-1.5 text-sm font-medium text-text">
            {connection.lastSyncStatus
              ? historyStatusLabel(connection.lastSyncStatus)
              : "No result yet"}
          </p>
        </div>
      </div>

      {connection.lastError ? (
        <div
          role="status"
          className="mt-4 flex items-start gap-2.5 rounded-xl border border-warning/25 bg-warning-light px-4 py-3 text-xs leading-5 text-warning-ink"
        >
          <AlertCircleIcon className="mt-0.5 size-4 shrink-0" />
          <div>
            <p>{connection.lastError}</p>
            {connection.lastErrorAt ? (
              <p className="mt-1 text-[11px] text-warning/80">
                Recorded {formatDateTimeUTC(connection.lastErrorAt)}
              </p>
            ) : null}
          </div>
        </div>
      ) : null}

      {connection.status === "needs_reauth" ? (
        <div className="mt-4 flex flex-col gap-3 rounded-xl border border-warning/25 bg-warning-light px-4 py-3 text-xs leading-5 text-warning-ink sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-start gap-2">
            <InfoIcon className="mt-0.5 size-4 shrink-0" />
            Google access expired or was revoked. Sign out and sign in again to reconnect Google
            access, then run a sync.
          </p>
          <SignOutButton variant="compact" />
        </div>
      ) : null}

      <div className="mt-6 border-t border-border pt-5">
        <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-text-subtle">
          Sync History
        </h3>

        {history.length === 0 ? (
          <p className="mt-3 text-sm text-text-muted">No sync runs recorded yet.</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead>
                <tr className="border-b border-border text-[11px] uppercase tracking-[0.12em] text-text-subtle">
                  <th scope="col" className="py-2.5 pr-4 font-medium">
                    Started
                  </th>
                  <th scope="col" className="px-4 py-2.5 font-medium">
                    Trigger
                  </th>
                  <th scope="col" className="px-4 py-2.5 font-medium">
                    Status
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-right font-medium">
                    Records updated
                  </th>
                  <th scope="col" className="py-2.5 pl-4 font-medium">
                    Details
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {history.map((item) => {
                  const details = item.errorMessage
                    ? item.errorMessage
                    : item.warningMessage
                      ? item.warningMessage
                      : `${item.videosCreated} new videos · ${item.videosUpdated} updated videos · ${item.analyticsDaysUpdated} analytics days`;

                  return (
                    <tr key={item.id} className="align-top">
                      <td className="whitespace-nowrap py-3 pr-4 text-xs text-text-muted">
                        {formatDateTimeUTC(item.startedAt)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-text-muted">
                        {triggerLabel(item.trigger)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <span
                          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${historyStatusClass(item.status)}`}
                        >
                          {historyStatusLabel(item.status)}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right text-xs font-medium text-text">
                        {item.recordsUpdated}
                      </td>
                      <td className="max-w-xs py-3 pl-4 text-xs leading-5 text-text-subtle">
                        {details}
                        {item.errorCode ? (
                          <span className="mt-0.5 block font-mono text-[10px]">
                            {item.errorCode}
                          </span>
                        ) : null}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}