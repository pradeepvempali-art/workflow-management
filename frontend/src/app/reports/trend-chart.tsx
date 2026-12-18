"use client";

import { useEffect, useRef, useState } from "react";

export type TrendBucket = {
  key: string;
  label: string;
  created: number;
  completed: number;
};

// Validated categorical slots 1 and 2 (blue, orange)
const SERIES = [
  { id: "created", name: "Created", color: "#257de0" },
  { id: "completed", name: "Completed", color: "#f47230" },
] as const;

const HEIGHT = 260;
const PADDING = { top: 16, right: 12, bottom: 34, left: 36 };
const MAX_BAR = 24;
const BAR_GAP = 2;

function niceMax(value: number) {
  if (value <= 4) return 4;
  const step = Math.pow(10, Math.floor(Math.log10(value)));
  for (const multiple of [1, 2, 2.5, 5, 10]) {
    const candidate = multiple * step;
    if (candidate >= value) return Math.ceil(candidate / 4) * 4;
  }
  return value;
}

// Column with a 4px rounded top and a square bottom on the baseline
function columnPath(x: number, y: number, width: number, height: number) {
  if (height <= 0) return "";
  const radius = Math.min(4, width / 2, height);
  return [
    `M${x},${y + height}`,
    `V${y + radius}`,
    `Q${x},${y} ${x + radius},${y}`,
    `H${x + width - radius}`,
    `Q${x + width},${y} ${x + width},${y + radius}`,
    `V${y + height}`,
    "Z",
  ].join(" ");
}

export default function TrendChart({
  data,
  groupedBy,
}: {
  data: TrendBucket[];
  groupedBy: "day" | "week";
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(720);
  const [active, setActive] = useState<number | null>(null);
  const [showTable, setShowTable] = useState(false);

  // Redraw at the real width of the card
  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      setWidth(Math.max(320, Math.round(entry.contentRect.width)));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const peak = Math.max(0, ...data.map((bucket) => Math.max(bucket.created, bucket.completed)));
  const yMax = niceMax(peak);
  const plotWidth = width - PADDING.left - PADDING.right;
  const plotHeight = HEIGHT - PADDING.top - PADDING.bottom;
  const band = plotWidth / Math.max(data.length, 1);
  const barWidth = Math.max(2, Math.min(MAX_BAR, (band * 0.7 - BAR_GAP) / 2));
  const groupWidth = barWidth * 2 + BAR_GAP;
  const y = (value: number) => PADDING.top + plotHeight - (value / yMax) * plotHeight;
  const ticks = [0, 1, 2, 3, 4].map((step) => (yMax / 4) * step);

  // Show only some date labels so they never overlap
  const labelEvery = Math.max(1, Math.ceil(data.length / Math.floor(plotWidth / 64)));
  const shortLabel = (bucket: TrendBucket) => bucket.label.replace("Week of ", "");

  const activeBucket = active !== null ? data[active] : null;
  const tooltipLeft =
    active !== null
      ? Math.min(Math.max(PADDING.left + band * active + band / 2, 90), width - 90)
      : 0;

  const totalCreated = data.reduce((sum, bucket) => sum + bucket.created, 0);
  const totalCompleted = data.reduce((sum, bucket) => sum + bucket.completed, 0);

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        {/* Legend */}
        <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-600">
          {SERIES.map((series) => (
            <span key={series.id} className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: series.color }} />
              {series.name}
              <span className="font-bold text-slate-900">
                {series.id === "created" ? totalCreated : totalCompleted}
              </span>
            </span>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setShowTable((value) => !value)}
          className="rounded-lg px-2.5 py-1 text-xs font-bold text-blue-700 transition hover:bg-blue-50"
        >
          {showTable ? "Show chart" : "Show as table"}
        </button>
      </div>

      {showTable ? (
        <div className="max-h-[300px] overflow-auto rounded-xl border border-slate-200">
          <table className="w-full text-left text-sm">
            <thead className="sticky top-0 bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-2.5 font-semibold">{groupedBy === "week" ? "Week" : "Day"}</th>
                <th className="px-4 py-2.5 text-right font-semibold">Created</th>
                <th className="px-4 py-2.5 text-right font-semibold">Completed</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.map((bucket) => (
                <tr key={bucket.key}>
                  <td className="px-4 py-2 text-slate-700">{bucket.label}</td>
                  <td className="px-4 py-2 text-right font-semibold tabular-nums text-slate-900">{bucket.created}</td>
                  <td className="px-4 py-2 text-right font-semibold tabular-nums text-slate-900">{bucket.completed}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div ref={containerRef} className="relative" onMouseLeave={() => setActive(null)}>
          <svg
            width={width}
            height={HEIGHT}
            role="img"
            aria-label={`Tasks created and completed per ${groupedBy}. ${totalCreated} created, ${totalCompleted} completed.`}
            className="block"
          >
            {/* Gridlines and y-axis numbers */}
            {ticks.map((tick) => (
              <g key={tick}>
                <line
                  x1={PADDING.left}
                  x2={width - PADDING.right}
                  y1={y(tick)}
                  y2={y(tick)}
                  stroke={tick === 0 ? "#cbd5e1" : "#eef2f7"}
                  strokeWidth={1}
                />
                <text
                  x={PADDING.left - 8}
                  y={y(tick)}
                  textAnchor="end"
                  dominantBaseline="middle"
                  className="fill-slate-400 text-[11px] tabular-nums"
                >
                  {Number.isInteger(tick) ? tick : tick.toFixed(1)}
                </text>
              </g>
            ))}

            {data.map((bucket, index) => {
              const groupX = PADDING.left + band * index + (band - groupWidth) / 2;
              const dimmed = active !== null && active !== index;

              return (
                <g key={bucket.key} opacity={dimmed ? 0.45 : 1}>
                  {SERIES.map((series, seriesIndex) => {
                    const value = bucket[series.id];
                    const top = y(value);
                    return (
                      <path
                        key={series.id}
                        d={columnPath(
                          groupX + seriesIndex * (barWidth + BAR_GAP),
                          top,
                          barWidth,
                          PADDING.top + plotHeight - top,
                        )}
                        fill={series.color}
                      />
                    );
                  })}

                  {index % labelEvery === 0 && (
                    <text
                      x={PADDING.left + band * index + band / 2}
                      y={HEIGHT - PADDING.bottom + 18}
                      textAnchor="middle"
                      className="fill-slate-500 text-[11px]"
                    >
                      {shortLabel(bucket)}
                    </text>
                  )}

                  {/* Hover and keyboard target: the whole column of the band */}
                  <rect
                    x={PADDING.left + band * index}
                    y={PADDING.top}
                    width={band}
                    height={plotHeight}
                    fill="transparent"
                    tabIndex={0}
                    aria-label={`${bucket.label}: ${bucket.created} created, ${bucket.completed} completed`}
                    onMouseEnter={() => setActive(index)}
                    onFocus={() => setActive(index)}
                    onBlur={() => setActive(null)}
                    className="cursor-default outline-none"
                  />
                </g>
              );
            })}
          </svg>

          {activeBucket && (
            <div
              className="pointer-events-none absolute top-0 z-10 w-[170px] -translate-x-1/2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs shadow-lg"
              style={{ left: tooltipLeft }}
            >
              <p className="font-bold text-slate-900">{activeBucket.label}</p>
              {SERIES.map((series) => (
                <p key={series.id} className="mt-1.5 flex items-center justify-between gap-3 text-slate-600">
                  <span className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-sm" style={{ backgroundColor: series.color }} />
                    {series.name}
                  </span>
                  <span className="font-bold tabular-nums text-slate-900">{activeBucket[series.id]}</span>
                </p>
              ))}
            </div>
          )}

          {peak === 0 && (
            <p className="absolute inset-x-0 top-[40%] text-center text-sm text-slate-400">
              No tasks were created or completed in this period.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
