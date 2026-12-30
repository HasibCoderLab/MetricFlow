"use client";

import { useId, useState } from "react";

import {
  formatCompactCount,
  formatCount,
  formatDateOnlyUTC,
  formatDuration,
  formatMinutes,
  formatPercent,
} from "@/lib/format";

export type ChartUnit = "count" | "minutes" | "duration" | "percent";

export type ChartPoint = {
  date: string;
  value: number;
};

export type ChartColor = "primary" | "blue" | "warning";

const COLORS: Record<ChartColor, string> = {
  primary: "#2563EB",
  blue: "#3B82F6",
  warning: "#F59E0B",
};

const VIEW_WIDTH = 760;
const VIEW_HEIGHT = 260;
const PADDING = { top: 18, right: 14, bottom: 30, left: 52 };

function formatValue(value: number, unit: ChartUnit): string {
  switch (unit) {
    case "minutes":
      return formatMinutes(value);
    case "duration":
      return formatDuration(value);
    case "percent":
      return formatPercent(value);
    default:
      return formatCount(Math.round(value));
  }
}

function formatAxis(value: number, unit: ChartUnit): string {
  if (unit === "duration") {
    return formatDuration(value);
  }

  if (unit === "percent") {
    return `${formatCompactCount(value)}%`;
  }

  return formatCompactCount(value);
}

function formatShortDateUtc(date: string): string {
  const parsed = new Date(`${date}T00:00:00Z`);

  if (Number.isNaN(parsed.getTime())) {
    return date;
  }

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(parsed);
}

function niceCeiling(max: number): number {
  if (!Number.isFinite(max) || max <= 0) {
    return 1;
  }

  const exponent = Math.floor(Math.log10(max));
  const fraction = max / 10 ** exponent;
  const niceFraction =
    fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 2.5 ? 2.5 : fraction <= 5 ? 5 : 10;

  return niceFraction * 10 ** exponent;
}

type TimeSeriesChartProps = {
  points: ChartPoint[];
  variant: "line" | "bar";
  unit: ChartUnit;
  title: string;
  color?: ChartColor;
};

function TimeSeriesChart({
  points,
  variant,
  unit,
  title,
  color = "primary",
}: TimeSeriesChartProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const gradientId = useId();

  const count = points.length;

  if (count === 0) {
    return null;
  }

  const stroke = COLORS[color];
  const plotWidth = VIEW_WIDTH - PADDING.left - PADDING.right;
  const plotHeight = VIEW_HEIGHT - PADDING.top - PADDING.bottom;
  const baseline = PADDING.top + plotHeight;
  const band = plotWidth / count;
  const stepX = count > 1 ? plotWidth / (count - 1) : 0;
  const maxValue = Math.max(...points.map((point) => point.value), 0);
  const axisMax = niceCeiling(maxValue);

  const xFor = (index: number): number => {
    if (variant === "bar") {
      return PADDING.left + (index + 0.5) * band;
    }

    if (count === 1) {
      return PADDING.left + plotWidth / 2;
    }

    return PADDING.left + index * stepX;
  };

  const yFor = (value: number): number =>
    PADDING.top + plotHeight - (Math.max(0, value) / axisMax) * plotHeight;

  const linePath = points
    .map((point, index) => `${index === 0 ? "M" : "L"}${xFor(index).toFixed(2)},${yFor(point.value).toFixed(2)}`)
    .join(" ");

  const areaPath =
    count > 0
      ? `${linePath} L${xFor(count - 1).toFixed(2)},${baseline} L${xFor(0).toFixed(2)},${baseline} Z`
      : "";

  const ticks = [0, 0.25, 0.5, 0.75, 1].map((fraction) => axisMax * fraction);

  const xTickIndices = Array.from(
    new Set(
      count <= 5
        ? points.map((_, index) => index)
        : [0, Math.round((count - 1) * 0.25), Math.round((count - 1) * 0.5), Math.round((count - 1) * 0.75), count - 1],
    ),
  );

  const activePoint = activeIndex !== null ? points[activeIndex] : null;
  const activeX = activeIndex !== null ? xFor(activeIndex) : null;
  const activeY = activePoint ? yFor(activePoint.value) : null;

  return (
    <div className="min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <p className="text-xs font-medium text-text-muted">{title}</p>
        <p className="text-xs font-medium text-text" aria-live="polite">
          {activePoint
            ? `${formatDateOnlyUTC(activePoint.date)} · ${formatValue(activePoint.value, unit)}`
            : "Hover or tap to inspect"}
        </p>
      </div>

      <svg
        viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
        className="mt-2 h-auto w-full select-none"
        role="img"
        aria-label={`${title} chart`}
        onPointerLeave={() => setActiveIndex(null)}
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={stroke} stopOpacity="0.2" />
            <stop offset="100%" stopColor={stroke} stopOpacity="0" />
          </linearGradient>
        </defs>

        {ticks.map((tick, index) => {
          const y = yFor(tick);

          return (
            <g key={index}>
              <line
                x1={PADDING.left}
                x2={VIEW_WIDTH - PADDING.right}
                y1={y}
                y2={y}
                stroke="#E2E8F0"
                strokeWidth="1"
              />
              <text
                x={PADDING.left - 8}
                y={y + 3.5}
                textAnchor="end"
                fontSize="10"
                fill="#64748B"
              >
                {formatAxis(tick, unit)}
              </text>
            </g>
          );
        })}

        {xTickIndices.map((index) => (
          <text
            key={index}
            x={Math.min(
              VIEW_WIDTH - PADDING.right - 18,
              Math.max(PADDING.left + 18, xFor(index)),
            )}
            y={VIEW_HEIGHT - 8}
            textAnchor="middle"
            fontSize="10"
            fill="#64748B"
          >
            {formatShortDateUtc(points[index].date)}
          </text>
        ))}

        {activeX !== null ? (
          <line
            x1={activeX}
            x2={activeX}
            y1={PADDING.top}
            y2={baseline}
            stroke="#CBD5E1"
            strokeWidth="1"
            strokeDasharray="3 3"
          />
        ) : null}

        {variant === "line" ? (
          <>
            <path d={areaPath} fill={`url(#${gradientId})`} />
            <path
              d={linePath}
              fill="none"
              stroke={stroke}
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {count <= 60
              ? points.map((point, index) => (
                  <circle
                    key={point.date}
                    cx={xFor(index)}
                    cy={yFor(point.value)}
                    r={activeIndex === index ? 4 : 2.4}
                    fill={activeIndex === index ? stroke : "#FFFFFF"}
                    stroke={stroke}
                    strokeWidth="1.6"
                  />
                ))
              : null}
            {count > 60 && activeX !== null && activeY !== null ? (
              <circle cx={activeX} cy={activeY} r="4" fill={stroke} />
            ) : null}
          </>
        ) : (
          points.map((point, index) => {
            const barWidth = Math.max(1.5, Math.min(26, band * 0.62));
            const x = xFor(index) - barWidth / 2;
            const y = yFor(point.value);
            const height = Math.max(0, baseline - y);

            return (
              <rect
                key={point.date}
                x={x}
                y={y}
                width={barWidth}
                height={height}
                rx={Math.min(3, barWidth / 2)}
                fill={stroke}
                opacity={activeIndex === null || activeIndex === index ? 0.9 : 0.35}
              />
            );
          })
        )}

        {points.map((point, index) => (
          <rect
            key={`hit-${point.date}`}
            x={PADDING.left + index * band}
            y={PADDING.top}
            width={Math.max(band, 1)}
            height={plotHeight}
            fill="transparent"
            pointerEvents="all"
            onPointerEnter={() => setActiveIndex(index)}
            onPointerDown={() => setActiveIndex(index)}
          />
        ))}
      </svg>
    </div>
  );
}

type SharedChartProps = Omit<TimeSeriesChartProps, "variant">;

export function LineChart(props: SharedChartProps) {
  return <TimeSeriesChart {...props} variant="line" />;
}

export function BarChart(props: SharedChartProps) {
  return <TimeSeriesChart {...props} variant="bar" />;
}