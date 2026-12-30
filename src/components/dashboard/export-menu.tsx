import { DownloadIcon } from "@/components/icons";

type ExportMenuProps = {
  rangeKey: string;
  startDate: string;
  endDate: string;
};

export function ExportMenu({ rangeKey, startDate, endDate }: ExportMenuProps) {
  const reportParams = new URLSearchParams({ range: rangeKey });

  if (rangeKey === "custom") {
    reportParams.set("from", startDate);
    reportParams.set("to", endDate);
  }

  const links = [
    {
      href: "/api/export/channel",
      label: "Channel statistics",
      hint: "Lifetime channel stats as CSV",
    },
    {
      href: "/api/export/videos",
      label: "Video performance",
      hint: "All stored videos and stats as CSV",
    },
    {
      href: "/api/export/analytics",
      label: "Historical analytics",
      hint: "All stored daily analytics as CSV",
    },
    {
      href: `/api/export/report?${reportParams.toString()}`,
      label: "Selected range report",
      hint: "Daily rows and totals for this range",
    },
  ];

  return (
    <details className="group relative">
      <summary className="inline-flex h-10 cursor-pointer list-none items-center gap-2 rounded-xl border border-line bg-panel/70 px-4 text-sm font-medium text-ink transition hover:border-line-strong hover:bg-panel-raised [&::-webkit-details-marker]:hidden">
        <DownloadIcon className="size-4 text-muted" />
        Export CSV
      </summary>
      <div className="absolute right-0 z-30 mt-2 w-72 overflow-hidden rounded-2xl border border-line bg-panel shadow-2xl shadow-black/40">
        <ul className="divide-y divide-line/70">
          {links.map((link) => (
            <li key={link.href}>
              <a
                href={link.href}
                className="block px-4 py-3 transition hover:bg-panel-raised"
              >
                <span className="block text-sm font-medium text-ink">{link.label}</span>
                <span className="mt-0.5 block text-[11px] text-subtle">{link.hint}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </details>
  );
}
