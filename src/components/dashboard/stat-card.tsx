import type { ReactNode } from "react";

type StatCardProps = {
  label: string;
  value: string;
  hint?: string;
  icon?: ReactNode;
  tone?: "default" | "positive" | "negative";
};

export function StatCard({ label, value, hint, icon, tone = "default" }: StatCardProps) {
  const valueColor =
    tone === "positive"
      ? "text-success"
      : tone === "negative"
        ? "text-danger"
        : "text-text";

  return (
    <div className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-text-muted">{label}</p>
        {icon ? <span className="text-text-subtle">{icon}</span> : null}
      </div>
      <p className={`mt-2.5 text-2xl font-semibold tracking-[-0.03em] ${valueColor}`}>
        {value}
      </p>
      {hint ? <p className="mt-1.5 text-[11px] leading-4 text-text-subtle">{hint}</p> : null}
    </div>
  );
}