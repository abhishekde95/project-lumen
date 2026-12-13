"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  bpCategoryMeta,
  cToF,
  kgToLbs,
  kmToMi,
  mlToOz,
} from "@/lib/healthStatus";
import { useLumenStore } from "@/lib/store";
import type {
  BpReadingPoint,
  DailyHealthTrendPoint,
  DistanceUnit,
  RhythmDayRow,
  TempUnit,
  VolumeUnit,
  WeightUnit,
} from "@/lib/types";

function useChartColors() {
  const { theme } = useLumenStore();
  const isDark = theme === "dark";
  return {
    grid: isDark ? "#1e293b" : "#e2e8f0",
    tick: isDark ? "#94a3b8" : "#64748b",
    tooltip: {
      backgroundColor: isDark ? "#0f172a" : "#ffffff",
      border: isDark ? "1px solid #334155" : "1px solid #cbd5e1",
      borderRadius: "12px",
      fontSize: "12px",
      color: isDark ? "#f1f5f9" : "#0f172a",
    },
  };
}

const CHART_MARGIN = { top: 8, right: 8, left: 0, bottom: 0 };

export function BpTrendChart({
  readings,
  dailyData,
  mode,
  showPulse,
}: {
  readings: BpReadingPoint[];
  dailyData: DailyHealthTrendPoint[];
  mode: "readings" | "daily";
  showPulse: boolean;
}) {
  const colors = useChartColors();
  const hasData =
    mode === "readings"
      ? readings.length > 0
      : dailyData.some((d) => d.avgSystolic !== null);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white px-3 py-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/75 dark:shadow-none sm:p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
          Blood Pressure Trend ({mode === "readings" ? "All Readings" : "Daily Averages"})
        </h3>
        <span className="text-[11px] text-slate-500 dark:text-slate-400">
          mmHg · Dashed lines: 140 / 90 threshold
        </span>
      </div>

      {!hasData ? (
        <div className="flex h-52 items-center justify-center text-xs text-slate-500 dark:text-slate-400">
          No blood pressure readings logged in this window.
        </div>
      ) : (
        <div className="h-64 w-full sm:h-72">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={mode === "readings" ? readings : dailyData}
              margin={CHART_MARGIN}
            >
              <CartesianGrid strokeDasharray="3 3" stroke={colors.grid} vertical={false} />
              <XAxis
                dataKey={mode === "readings" ? "fullTime" : "label"}
                tick={{ fill: colors.tick, fontSize: 10 }}
                minTickGap={22}
              />
              <YAxis
                width={34}
                domain={[50, "auto"]}
                tick={{ fill: colors.tick, fontSize: 11 }}
              />
              <Tooltip contentStyle={colors.tooltip} />
              <Legend wrapperStyle={{ fontSize: "11px" }} />
              <ReferenceLine
                y={140}
                stroke="#f43f5e"
                strokeDasharray="4 4"
                strokeOpacity={0.75}
              />
              <ReferenceLine
                y={90}
                stroke="#f97316"
                strokeDasharray="4 4"
                strokeOpacity={0.75}
              />
              <Line
                type="monotone"
                dataKey={mode === "readings" ? "systolic" : "avgSystolic"}
                name="Systolic"
                stroke="#f43f5e"
                strokeWidth={2.5}
                dot={{ r: 3.5 }}
                connectNulls
              />
              <Line
                type="monotone"
                dataKey={mode === "readings" ? "diastolic" : "avgDiastolic"}
                name="Diastolic"
                stroke="#fb923c"
                strokeWidth={2.5}
                dot={{ r: 3.5 }}
                connectNulls
              />
              {showPulse && (
                <Line
                  type="monotone"
                  dataKey={mode === "readings" ? "pulse" : "avgPulse"}
                  name="Pulse (bpm)"
                  stroke="#a855f7"
                  strokeWidth={1.8}
                  strokeDasharray="3 3"
                  dot={{ r: 2.5 }}
                  connectNulls
                />
              )}
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}

export function MedAdherenceChart({
  data,
  scheduledTarget,
}: {
  data: DailyHealthTrendPoint[];
  scheduledTarget: number;
}) {
  const colors = useChartColors();
  return (
    <div className="rounded-2xl border border-slate-200 bg-white px-3 py-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/75 dark:shadow-none sm:p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
          BP Medication Doses
        </h3>
        <span className="text-[11px] text-slate-500 dark:text-slate-400">
          {scheduledTarget > 0 ? `Target: ${scheduledTarget}/day` : "Doses / day"}
        </span>
      </div>
      <div className="h-56 w-full sm:h-60">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={CHART_MARGIN}>
            <CartesianGrid strokeDasharray="3 3" stroke={colors.grid} vertical={false} />
            <XAxis dataKey="label" tick={{ fill: colors.tick, fontSize: 11 }} />
            <YAxis width={28} allowDecimals={false} tick={{ fill: colors.tick, fontSize: 11 }} />
            <Tooltip contentStyle={colors.tooltip} />
            <Legend wrapperStyle={{ fontSize: "11px" }} />
            {scheduledTarget > 0 && (
              <ReferenceLine
                y={scheduledTarget}
                stroke="#14b8a6"
                strokeDasharray="4 4"
                strokeOpacity={0.8}
              />
            )}
            <Bar
              dataKey="bpMedsTaken"
              name="BP Meds Taken"
              fill="#14b8a6"
              radius={[4, 4, 0, 0]}
            />
            <Bar
              dataKey="otherMedsTaken"
              name="Other Meds / Supplements"
              fill="#94a3b8"
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function WaterBarChart({
  data,
  unit,
  goalMl,
}: {
  data: DailyHealthTrendPoint[];
  unit: VolumeUnit;
  goalMl: number;
}) {
  const colors = useChartColors();
  const goalDisplay = unit === "oz" ? mlToOz(goalMl) : Math.round(goalMl);
  const chartData = data.map((d) => ({
    ...d,
    waterDisplay: unit === "oz" ? mlToOz(d.waterMl) : d.waterMl,
  }));

  return (
    <div className="rounded-2xl border border-slate-200 bg-white px-3 py-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/75 dark:shadow-none sm:p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
          Water Intake ({unit})
        </h3>
        <span className="text-[11px] text-slate-500 dark:text-slate-400">
          Goal: {goalDisplay} {unit}/day
        </span>
      </div>
      <div className="h-56 w-full sm:h-60">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={CHART_MARGIN}>
            <CartesianGrid strokeDasharray="3 3" stroke={colors.grid} vertical={false} />
            <XAxis dataKey="label" tick={{ fill: colors.tick, fontSize: 11 }} />
            <YAxis width={34} tick={{ fill: colors.tick, fontSize: 11 }} />
            <Tooltip contentStyle={colors.tooltip} />
            <Legend wrapperStyle={{ fontSize: "11px" }} />
            <ReferenceLine
              y={goalDisplay}
              stroke="#0ea5e9"
              strokeDasharray="4 4"
              strokeOpacity={0.8}
            />
            <Bar
              dataKey="waterDisplay"
              name={`Water (${unit})`}
              fill="#0ea5e9"
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function WalkBarChart({
  data,
  unit,
  goalMins,
  mode,
}: {
  data: DailyHealthTrendPoint[];
  unit: DistanceUnit;
  goalMins: number;
  mode: "mins" | "distance";
}) {
  const colors = useChartColors();
  const chartData = data.map((d) => ({
    ...d,
    distDisplay: unit === "mi" ? kmToMi(d.walkKm) : d.walkKm,
  }));

  return (
    <div className="rounded-2xl border border-slate-200 bg-white px-3 py-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/75 dark:shadow-none sm:p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
          Daily Walks ({mode === "mins" ? "Minutes" : unit})
        </h3>
        <span className="text-[11px] text-slate-500 dark:text-slate-400">
          {mode === "mins" ? `Goal: ${goalMins}m/day` : `${unit} / day`}
        </span>
      </div>
      <div className="h-56 w-full sm:h-60">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={CHART_MARGIN}>
            <CartesianGrid strokeDasharray="3 3" stroke={colors.grid} vertical={false} />
            <XAxis dataKey="label" tick={{ fill: colors.tick, fontSize: 11 }} />
            <YAxis width={32} tick={{ fill: colors.tick, fontSize: 11 }} />
            <Tooltip contentStyle={colors.tooltip} />
            <Legend wrapperStyle={{ fontSize: "11px" }} />
            {mode === "mins" && goalMins > 0 && (
              <ReferenceLine
                y={goalMins}
                stroke="#10b981"
                strokeDasharray="4 4"
                strokeOpacity={0.8}
              />
            )}
            <Bar
              dataKey={mode === "mins" ? "walkMins" : "distDisplay"}
              name={mode === "mins" ? "Walk Minutes" : `Distance (${unit})`}
              fill="#10b981"
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function SleepBarChart({
  data,
  goalHours,
}: {
  data: DailyHealthTrendPoint[];
  goalHours: number;
}) {
  const colors = useChartColors();
  return (
    <div className="rounded-2xl border border-slate-200 bg-white px-3 py-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/75 dark:shadow-none sm:p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
          Sleep Hours (Night vs. Day Naps)
        </h3>
        <span className="text-[11px] text-slate-500 dark:text-slate-400">
          Target: {goalHours}h/day
        </span>
      </div>
      <div className="h-56 w-full sm:h-60">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={CHART_MARGIN}>
            <CartesianGrid strokeDasharray="3 3" stroke={colors.grid} vertical={false} />
            <XAxis dataKey="label" tick={{ fill: colors.tick, fontSize: 11 }} />
            <YAxis width={30} tick={{ fill: colors.tick, fontSize: 11 }} />
            <Tooltip contentStyle={colors.tooltip} />
            <Legend wrapperStyle={{ fontSize: "11px" }} />
            {goalHours > 0 && (
              <ReferenceLine
                y={goalHours}
                stroke="#6366f1"
                strokeDasharray="4 4"
                strokeOpacity={0.8}
              />
            )}
            <Bar dataKey="nightSleepHours" name="Night (7p–7a)" stackId="sleep" fill="#4f46e5" />
            <Bar
              dataKey="daySleepHours"
              name="Day Naps (7a–7p)"
              stackId="sleep"
              fill="#a5b4fc"
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function VitalsTrendChart({
  data,
  metric,
  tempUnit,
  weightUnit,
}: {
  data: DailyHealthTrendPoint[];
  metric: "pain" | "mood" | "temp" | "weight";
  tempUnit: TempUnit;
  weightUnit: WeightUnit;
}) {
  const colors = useChartColors();
  const chartData = data.map((d) => ({
    label: d.label,
    pain: d.avgPain,
    mood: d.avgMood,
    temp: d.maxTempC != null ? (tempUnit === "F" ? cToF(d.maxTempC) : d.maxTempC) : null,
    weight:
      d.avgWeightKg != null
        ? weightUnit === "lbs"
          ? kgToLbs(d.avgWeightKg)
          : d.avgWeightKg
        : null,
  }));

  const hasData = chartData.some((row) => row[metric] !== null);

  const meta = {
    pain: {
      title: "Daily Avg Pain Level (0–10)",
      color: "#f59e0b",
      domain: [0, 10] as [number, number],
      refY: null as number | null,
      unitLabel: "0–10 scale",
    },
    mood: {
      title: "Daily Avg Mood Score (1–5)",
      color: "#8b5cf6",
      domain: [1, 5] as [number, number],
      refY: null as number | null,
      unitLabel: "1–5 scale",
    },
    temp: {
      title: `Daily Peak Temperature (°${tempUnit})`,
      color: "#f97316",
      domain: (tempUnit === "F" ? [96, 102] : [35.5, 39.5]) as [number, number],
      refY: tempUnit === "F" ? 100.4 : 38.0,
      unitLabel: tempUnit === "F" ? "Fever line: 100.4°F" : "Fever line: 38.0°C",
    },
    weight: {
      title: `Postpartum Weight (${weightUnit})`,
      color: "#06b6d4",
      domain: ["auto", "auto"] as ["auto", "auto"],
      refY: null as number | null,
      unitLabel: weightUnit,
    },
  }[metric];

  return (
    <div className="rounded-2xl border border-slate-200 bg-white px-3 py-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/75 dark:shadow-none sm:p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{meta.title}</h3>
        <span className="text-[11px] text-slate-500 dark:text-slate-400">{meta.unitLabel}</span>
      </div>
      {!hasData ? (
        <div className="flex h-48 items-center justify-center text-xs text-slate-500 dark:text-slate-400">
          No {metric} entries logged in this window.
        </div>
      ) : (
        <div className="h-56 w-full sm:h-60">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={CHART_MARGIN}>
              <CartesianGrid strokeDasharray="3 3" stroke={colors.grid} vertical={false} />
              <XAxis dataKey="label" tick={{ fill: colors.tick, fontSize: 11 }} />
              <YAxis width={36} domain={meta.domain} tick={{ fill: colors.tick, fontSize: 11 }} />
              <Tooltip contentStyle={colors.tooltip} />
              {meta.refY !== null && (
                <ReferenceLine
                  y={meta.refY}
                  stroke="#f43f5e"
                  strokeDasharray="4 4"
                  strokeOpacity={0.8}
                />
              )}
              <Line
                type="monotone"
                dataKey={metric}
                name={meta.title}
                stroke={meta.color}
                strokeWidth={2.5}
                dot={{ r: 3.5 }}
                connectNulls
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}

export function RecoveryRhythmChart({ rows }: { rows: RhythmDayRow[] }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/75 dark:shadow-none">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
          24-Hour Recovery Rhythm
        </h3>
        <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
          <span className="flex items-center gap-1">
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-indigo-500" /> Sleep
          </span>
          <span className="flex items-center gap-1">
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-emerald-500" /> Walk
          </span>
          <span className="flex items-center gap-1">
            <span className="inline-block h-2 w-2 rounded-full bg-rose-500" /> BP Check
          </span>
          <span className="flex items-center gap-1">
            <span className="inline-block h-2 w-2 rounded-full bg-teal-400" /> BP Med
          </span>
        </div>
      </div>

      <div className="mb-1.5 flex justify-between pl-14 text-[10px] text-slate-500">
        <span>12a</span>
        <span>6a</span>
        <span>12p</span>
        <span>6p</span>
        <span>12a</span>
      </div>

      <div className="space-y-1.5">
        {rows.map((row) => (
          <div key={row.dayKey} className="flex items-center gap-2">
            <span className="w-12 shrink-0 text-[11px] text-slate-500 dark:text-slate-400">
              {row.label}
            </span>
            <div className="relative h-5 flex-1 overflow-hidden rounded-md bg-slate-100 ring-1 ring-slate-200 dark:bg-slate-950 dark:ring-slate-800">
              {row.sleepBlocks.map((blk, i) => {
                const left = (blk.startHour / 24) * 100;
                const width = Math.max(1, ((blk.endHour - blk.startHour) / 24) * 100);
                return (
                  <div
                    key={`s-${i}`}
                    style={{ left: `${left}%`, width: `${width}%` }}
                    className="absolute inset-y-0.5 rounded-sm bg-indigo-500/75"
                  />
                );
              })}
              {row.walkBlocks.map((blk, i) => {
                const left = (blk.startHour / 24) * 100;
                const width = Math.max(1.2, ((blk.endHour - blk.startHour) / 24) * 100);
                return (
                  <div
                    key={`w-${i}`}
                    style={{ left: `${left}%`, width: `${width}%` }}
                    className="absolute inset-y-0.5 rounded-sm bg-emerald-500/85"
                  />
                );
              })}
              {row.medHours.map((hr, i) => (
                <div
                  key={`m-${i}`}
                  style={{ left: `${(hr / 24) * 100}%` }}
                  className="absolute top-1 h-2 w-2 -translate-x-1/2 rounded-full bg-teal-400 ring-1 ring-white dark:ring-slate-950"
                />
              ))}
              {row.bpMarkers.map((bp, i) => (
                <div
                  key={`b-${i}`}
                  style={{
                    left: `${(bp.hour / 24) * 100}%`,
                    backgroundColor: bpCategoryMeta(bp.category).dotColor,
                  }}
                  className="absolute bottom-1 h-2 w-2 -translate-x-1/2 rounded-full ring-1 ring-white dark:ring-slate-950"
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
