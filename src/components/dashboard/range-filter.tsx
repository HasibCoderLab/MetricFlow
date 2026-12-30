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
        ? "bg-accent text-accent-ink shadow-[0_8px_24px_-12px_rgba(180,240,106,0.7)]"
        : "text-muted hover:bg-panel-raised hover:text-ink"
    }`;

  return (
    <div className="w-full">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div
          className="inline-flex w-fit flex-wrap items-center gap-1 rounded-xl border border-line bg-panel/70 p-1"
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
          <label className="flex flex-col gap-1 text-[10px] font-medium uppercase tracking-[0.12em] text-subtle">
            From
            <input
              type="date"
              name="from"
              value={fromValue}
              max={maxDate}
              onChange={(event) => setFromValue(event.target.value)}
              className="h-9 rounded-lg border border-line bg-panel px-2.5 text-xs text-ink [color-scheme:dark]"
            />
          </label>
          <label className="flex flex-col gap-1 text-[10px] font-medium uppercase tracking-[0.12em] text-subtle">
            To
            <input
              type="date"
              name="to"
              value={toValue}
              max={maxDate}
              onChange={(event) => setToValue(event.target.value)}
              className="h-9 rounded-lg border border-line bg-panel px-2.5 text-xs text-ink [color-scheme:dark]"
            />
          </label>
          <button
            type="submit"
            disabled={isPending}
            className="h-9 rounded-lg border border-line-strong bg-panel-raised px-3.5 text-xs font-medium text-ink transition hover:border-accent/40 hover:text-accent-strong disabled:cursor-wait disabled:opacity-60"
          >
            {isPending ? "Applying..." : activeRange === "custom" ? "Update range" : "Apply custom"}
          </button>
        </form>
      </div>

      {error ? (
        <div
          role="alert"
          className="mt-3 flex items-start gap-2 rounded-xl border border-danger/25 bg-danger/10 px-3.5 py-2.5 text-xs leading-5 text-[#ffc9c9]"
        >
          <AlertCircleIcon className="mt-0.5 size-4 shrink-0" />
          <p>{error}</p>
        </div>
      ) : null}
    </div>
  );
}
