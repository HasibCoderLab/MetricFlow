"use client";

import { useState, useTransition, type FormEvent } from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { AlertCircleIcon } from "@/components/icons";
import type { AnalyticsRangeKey } from "@/lib/youtube/range";

const PRESETS: Array<{ key: Exclude<AnalyticsRangeKey, "custom">; label: string }> = [
  { key: "7d", label: "7 days" },
  { key: "28d", label: "28 days" },
  { key: "90d", label: "90 days" },
  { key: "365d", label: "1 year" },
];

type RangeFilterProps = {
  activeRange: AnalyticsRangeKey;
  startDate: string;
  endDate: string;
  maxDate: string;
};

export function RangeFilter({ activeRange, startDate, endDate, maxDate }: RangeFilterProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [fromValue, setFromValue] = useState(startDate);
  const [toValue, setToValue] = useState(endDate);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const from = fromValue.trim();
    const to = toValue.trim();

    if (!from || !to) {
      setError("Choose both a start date and an end date.");
      return;
    }

    if (from > to) {
      setError("The start date must be on or before the end date.");
      return;
    }

    if (to > maxDate) {
      setError("The end date cannot be after today.");
      return;
    }

    setError(null);
    const params = new URLSearchParams({ range: "custom", from, to });

    startTransition(() => {
      router.push(`/dashboard?${params.toString()}`);
    });
  };

  const linkClass = (isActive: boolean) =>
    `inline-flex h-9 items-center rounded-lg px-3 text-xs font-medium transition ${
      isActive
        ? "bg-primary text-primary-ink shadow-sm"
        : "text-text-muted hover:bg-surface-hover hover:text-text"
    }`;

  return (
    <div className="w-full">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div
          className="inline-flex w-fit flex-wrap items-center gap-1 rounded-xl border border-border bg-surface p-1"
          role="group"
          aria-label="Date range"
        >
          {PRESETS.map((preset) => (
            <Link
              key={preset.key}
              href={`/dashboard?range=${preset.key}`}
              scroll={false}
              aria-current={activeRange === preset.key ? "true" : undefined}
              className={linkClass(activeRange === preset.key)}
            >
              {preset.label}
            </Link>
          ))}
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex flex-wrap items-end gap-2 sm:items-center"
          aria-label="Custom date range"
        >
          <label className="flex flex-col gap-1 text-[10px] font-medium uppercase tracking-[0.12em] text-text-subtle">
            From
            <input
              type="date"
              name="from"
              value={fromValue}
              max={maxDate}
              onChange={(event) => setFromValue(event.target.value)}
              className="h-9 rounded-lg border border-border bg-surface px-2.5 text-xs text-text"
            />
          </label>
          <label className="flex flex-col gap-1 text-[10px] font-medium uppercase tracking-[0.12em] text-text-subtle">
            To
            <input
              type="date"
              name="to"
              value={toValue}
              max={maxDate}
              onChange={(event) => setToValue(event.target.value)}
              className="h-9 rounded-lg border border-border bg-surface px-2.5 text-xs text-text"
            />
          </label>
          <button
            type="submit"
            disabled={isPending}
            className="h-9 rounded-lg border border-border bg-surface px-3.5 text-xs font-medium text-text transition hover:bg-surface-hover disabled:cursor-wait disabled:opacity-60"
          >
            {isPending ? "Applying..." : activeRange === "custom" ? "Update range" : "Apply custom"}
          </button>
        </form>
      </div>

      {error ? (
        <div
          role="alert"
          className="mt-3 flex items-start gap-2 rounded-xl border border-danger/20 bg-danger-light px-3.5 py-2.5 text-xs leading-5 text-danger-ink"
        >
          <AlertCircleIcon className="mt-0.5 size-4 shrink-0 text-danger" />
          <p>{error}</p>
        </div>
      ) : null}
    </div>
  );
}
