import {
  addUtcDays,
  daysBetweenInclusive,
  getTodayUtcDateOnly,
  parseDateOnly,
  toDateOnlyString,
} from "./dates";

export const ANALYTICS_RANGE_KEYS = ["7d", "28d", "90d", "365d", "custom"] as const;

export type AnalyticsRangeKey = (typeof ANALYTICS_RANGE_KEYS)[number];

const PRESET_DAYS: Record<Exclude<AnalyticsRangeKey, "custom">, number> = {
  "7d": 7,
  "28d": 28,
  "90d": 90,
  "365d": 365,
};

export const DEFAULT_RANGE_KEY: AnalyticsRangeKey = "28d";

export const MAX_CUSTOM_RANGE_DAYS = 1095;

export type AnalyticsRange = {
  key: AnalyticsRangeKey;
  isCustom: boolean;
  start: Date;
  end: Date;
  startDate: string;
  endDate: string;
  label: string;
};

export type RangeResolution =
  | { ok: true; range: AnalyticsRange }
  | { ok: false; error: string };

export type RangeInput = {
  range?: string | string[] | null;
  from?: string | string[] | null;
  to?: string | string[] | null;
};

function firstValue(value: string | string[] | null | undefined): string | null {
  if (Array.isArray(value)) {
    return value[0] ?? null;
  }

  return value ?? null;
}

export function buildPresetRange(
  key: Exclude<AnalyticsRangeKey, "custom">,
  now: Date = new Date(),
): AnalyticsRange {
  const today = getTodayUtcDateOnly(now);
  const start = addUtcDays(today, -(PRESET_DAYS[key] - 1));

  return {
    key,
    isCustom: false,
    start,
    end: today,
    startDate: toDateOnlyString(start),
    endDate: toDateOnlyString(today),
    label: `Last ${PRESET_DAYS[key]} days`,
  };
}

export function resolveAnalyticsRange(
  input: RangeInput,
  now: Date = new Date(),
): RangeResolution {
  const rawRange = firstValue(input.range)?.trim() || DEFAULT_RANGE_KEY;

  if (rawRange !== "custom") {
    if (rawRange in PRESET_DAYS) {
      return { ok: true, range: buildPresetRange(rawRange as Exclude<AnalyticsRangeKey, "custom">, now) };
    }

    return { ok: false, error: "Unknown date range. Choose 7, 28, 90, or 365 days, or a custom range." };
  }

  const fromRaw = firstValue(input.from)?.trim() ?? "";
  const toRaw = firstValue(input.to)?.trim() ?? "";

  if (!fromRaw || !toRaw) {
    return { ok: false, error: "Choose both a start date and an end date for the custom range." };
  }

  const start = parseDateOnly(fromRaw);
  const end = parseDateOnly(toRaw);

  if (!start || !end) {
    return { ok: false, error: "Enter valid dates in YYYY-MM-DD format." };
  }

  if (start.getTime() > end.getTime()) {
    return { ok: false, error: "The start date must be on or before the end date." };
  }

  const today = getTodayUtcDateOnly(now);

  if (end.getTime() > today.getTime()) {
    return { ok: false, error: "The end date cannot be after today." };
  }

  const dayCount = daysBetweenInclusive(start, end);

  if (dayCount > MAX_CUSTOM_RANGE_DAYS) {
    return {
      ok: false,
      error: `Custom ranges can cover up to ${MAX_CUSTOM_RANGE_DAYS} days.`,
    };
  }

  return {
    ok: true,
    range: {
      key: "custom",
      isCustom: true,
      start,
      end,
      startDate: toDateOnlyString(start),
      endDate: toDateOnlyString(end),
      label: `${toDateOnlyString(start)} to ${toDateOnlyString(end)}`,
    },
  };
}
