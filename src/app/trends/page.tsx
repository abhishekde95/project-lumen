"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, StickyNote } from "lucide-react";
import {
  BpTrendChart,
  MedAdherenceChart,
  RecoveryRhythmChart,
  SleepBarChart,
  VitalsTrendChart,
  WalkBarChart,
  WaterBarChart,
} from "@/components/charts/TrendCharts";
import {
  build24HourRecoveryRhythm,
  computeBpReadingSeries,
  computeDailyHealthTrends,
  getScheduledBpDoseCount,
  toLocalDayKey,
} from "@/lib/analytics";
import { formatTimeShort, mlToOz } from "@/lib/healthStatus";
import { useLumenStore } from "@/lib/store";

const PRESET_DAYS = [7, 14, 30];

export default function TrendsPage() {
  const { ready, events, profile } = useLumenStore();
  const [days, setDays] = useState(10);
  const [customInput, setCustomInput] = useState("10");
  const [bpMode, setBpMode] = useState<"readings" | "daily">("readings");
  const [showPulse, setShowPulse] = useState(false);
  const [walkMode, setWalkMode] = useState<"mins" | "distance">("mins");
  const [vitalMetric, setVitalMetric] = useState<"pain" | "mood" | "temp" | "weight">("pain");

  const dailyData = useMemo(
    () => computeDailyHealthTrends(events, profile, days),
    [events, profile, days]
  );

  const bpReadings = useMemo(
    () => computeBpReadingSeries(events, days),
    [events, days]
  );

  const rhythmRows = useMemo(
    () => build24HourRecoveryRhythm(events, Math.min(days, 14)),
    [events, days]
  );

  const scheduledBpTarget = useMemo(() => getScheduledBpDoseCount(profile), [profile]);

  const recentSymptomsAndNotes = useMemo(() => {
    const allowedDays = new Set(dailyData.map((d) => d.dayKey));
    return events.filter(
      (ev) =>
        (ev.eventType === "symptom" || ev.eventType === "note") &&
        allowedDays.has(toLocalDayKey(new Date(ev.startedAt)))
    );
  }, [events, dailyData]);

  const kpis = useMemo(() => {
    const activeDays = dailyData.filter(
      (d) =>
        d.bpCount > 0 ||
        d.bpMedsTaken > 0 ||
        d.waterMl > 0 ||
        d.walkMins > 0 ||
        d.totalSleepHours > 0
    );
    const denom = Math.max(1, activeDays.length);

    const avgSys =
      bpReadings.length > 0
        ? Math.round(bpReadings.reduce((a, r) => a + r.systolic, 0) / bpReadings.length)
        : null;
    const avgDia =
      bpReadings.length > 0
        ? Math.round(bpReadings.reduce((a, r) => a + r.diastolic, 0) / bpReadings.length)
        : null;
    const maxSys =
      bpReadings.length > 0 ? Math.max(...bpReadings.map((r) => r.systolic)) : null;
    const maxDia =
      bpReadings.length > 0 ? Math.max(...bpReadings.map((r) => r.diastolic)) : null;

    const totalBpMedsTaken = dailyData.reduce((a, d) => a + d.bpMedsTaken, 0);
    const totalBpMedsScheduled = activeDays.length * scheduledBpTarget;
    const adherencePct =
      totalBpMedsScheduled > 0
        ? Math.min(100, Math.round((totalBpMedsTaken / totalBpMedsScheduled) * 100))
        : null;

    const totalWaterMl = dailyData.reduce((a, d) => a + d.waterMl, 0);
    const totalWalkMins = dailyData.reduce((a, d) => a + d.walkMins, 0);
    const totalSleepHrs = dailyData.reduce((a, d) => a + d.totalSleepHours, 0);

    return {
      activeCount: activeDays.length,
      avgBp: avgSys != null && avgDia != null ? `${avgSys}/${avgDia}` : "—",
      peakBp: maxSys != null && maxDia != null ? `${maxSys}/${maxDia}` : "—",
      adherence: adherencePct != null ? `${adherencePct}%` : `${totalBpMedsTaken} doses`,
      avgWater:
        profile.volumeUnit === "oz"
          ? `${mlToOz(totalWaterMl / denom)} oz`
          : `${Math.round(totalWaterMl / denom)} ml`,
      avgWalk: `${Math.round(totalWalkMins / denom)}m`,
      avgSleep: `${(totalSleepHrs / denom).toFixed(1)}h`,
    };
  }, [dailyData, bpReadings, scheduledBpTarget, profile.volumeUnit]);

  if (!ready) {
    return (
      <div className="py-16 text-center text-sm text-slate-500 dark:text-slate-400">
        Loading trends...
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <header className="space-y-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            Recovery Trends & Charts
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Last {days} days ({kpis.activeCount} days with logged activity)
          </p>
        </div>

        {/* Rolling Window Selector */}
        <div className="flex flex-wrap items-center gap-2">
          {PRESET_DAYS.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => {
                setDays(d);
                setCustomInput(String(d));
              }}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                days === d
                  ? "bg-teal-600 text-white dark:bg-teal-400 dark:text-slate-950"
                  : "border border-slate-200 bg-white text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
              }`}
            >
              Last {d}d
            </button>
          ))}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const parsed = Math.max(1, Math.min(90, Number(customInput) || 7));
              setDays(parsed);
            }}
            className="flex items-center gap-1.5"
          >
            <input
              type="number"
              min={1}
              max={90}
              value={customInput}
              onChange={(e) => setCustomInput(e.target.value)}
              aria-label="Custom number of days"
              className="w-16 rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
            <button
              type="submit"
              className="rounded-xl border border-slate-300 bg-slate-100 px-2.5 py-1.5 text-xs font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              Set X days
            </button>
          </form>
        </div>
      </header>

      {/* Summary KPIs */}
      <section className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-800 dark:bg-slate-900/75 dark:shadow-none">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">Avg BP</div>
          <div className="mt-1 text-lg font-bold text-rose-700 dark:text-rose-300">
            {kpis.avgBp}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-800 dark:bg-slate-900/75 dark:shadow-none">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">Peak BP</div>
          <div className="mt-1 text-lg font-bold text-orange-700 dark:text-orange-300">
            {kpis.peakBp}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-800 dark:bg-slate-900/75 dark:shadow-none">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">BP Med Adherence</div>
          <div className="mt-1 text-lg font-bold text-teal-700 dark:text-teal-300">
            {kpis.adherence}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-800 dark:bg-slate-900/75 dark:shadow-none">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">Avg Water / Day</div>
          <div className="mt-1 text-lg font-bold text-sky-700 dark:text-sky-300">
            {kpis.avgWater}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-800 dark:bg-slate-900/75 dark:shadow-none">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">Avg Walk / Day</div>
          <div className="mt-1 text-lg font-bold text-emerald-700 dark:text-emerald-300">
            {kpis.avgWalk}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-800 dark:bg-slate-900/75 dark:shadow-none">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">Avg Sleep / Day</div>
          <div className="mt-1 text-lg font-bold text-indigo-700 dark:text-indigo-300">
            {kpis.avgSleep}
          </div>
        </div>
      </section>

      {/* Blood Pressure Chart + controls */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={() => setBpMode("readings")}
            className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
              bpMode === "readings"
                ? "bg-rose-100 text-rose-900 ring-1 ring-rose-400/60 dark:bg-rose-500/20 dark:text-rose-200"
                : "bg-slate-200 text-slate-600 dark:bg-slate-900 dark:text-slate-400"
            }`}
          >
            All Readings
          </button>
          <button
            type="button"
            onClick={() => setBpMode("daily")}
            className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
              bpMode === "daily"
                ? "bg-rose-100 text-rose-900 ring-1 ring-rose-400/60 dark:bg-rose-500/20 dark:text-rose-200"
                : "bg-slate-200 text-slate-600 dark:bg-slate-900 dark:text-slate-400"
            }`}
          >
            Daily Average
          </button>
          <button
            type="button"
            onClick={() => setShowPulse((v) => !v)}
            className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
              showPulse
                ? "bg-purple-100 text-purple-900 ring-1 ring-purple-400/60 dark:bg-purple-500/20 dark:text-purple-200"
                : "bg-slate-200 text-slate-600 dark:bg-slate-900 dark:text-slate-400"
            }`}
          >
            {showPulse ? "Hide Pulse" : "+ Pulse"}
          </button>
        </div>
        <BpTrendChart
          readings={bpReadings}
          dailyData={dailyData}
          mode={bpMode}
          showPulse={showPulse}
        />
      </div>

      {/* BP Meds + Water */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <MedAdherenceChart data={dailyData} scheduledTarget={scheduledBpTarget} />
        <WaterBarChart
          data={dailyData}
          unit={profile.volumeUnit}
          goalMl={profile.waterGoalMl}
        />
      </div>

      {/* Walks + Sleep */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="space-y-2">
          <div className="flex justify-end gap-1.5">
            <button
              type="button"
              onClick={() => setWalkMode("mins")}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
                walkMode === "mins"
                  ? "bg-emerald-100 text-emerald-900 ring-1 ring-emerald-400/60 dark:bg-emerald-500/20 dark:text-emerald-200"
                  : "bg-slate-200 text-slate-600 dark:bg-slate-900 dark:text-slate-400"
              }`}
            >
              Minutes
            </button>
            <button
              type="button"
              onClick={() => setWalkMode("distance")}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
                walkMode === "distance"
                  ? "bg-emerald-100 text-emerald-900 ring-1 ring-emerald-400/60 dark:bg-emerald-500/20 dark:text-emerald-200"
                  : "bg-slate-200 text-slate-600 dark:bg-slate-900 dark:text-slate-400"
              }`}
            >
              Distance ({profile.distanceUnit})
            </button>
          </div>
          <WalkBarChart
            data={dailyData}
            unit={profile.distanceUnit}
            goalMins={profile.walkGoalMins}
            mode={walkMode}
          />
        </div>

        <div className="space-y-2">
          <div className="hidden h-[26px] lg:block" />
          <SleepBarChart data={dailyData} goalHours={profile.sleepGoalHours} />
        </div>
      </div>

      {/* Postpartum Vitals Trend Selector (Pain, Mood, Temp, Weight) */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-end gap-1.5">
          {(
            [
              { id: "pain", label: "Pain (0–10)" },
              { id: "mood", label: "Mood (1–5)" },
              { id: "temp", label: `Temp (°${profile.tempUnit})` },
              { id: "weight", label: `Weight (${profile.weightUnit})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setVitalMetric(tab.id)}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
                vitalMetric === tab.id
                  ? "bg-teal-100 text-teal-900 ring-1 ring-teal-400/60 dark:bg-teal-500/20 dark:text-teal-200"
                  : "bg-slate-200 text-slate-600 dark:bg-slate-900 dark:text-slate-400"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <VitalsTrendChart
          data={dailyData}
          metric={vitalMetric}
          tempUnit={profile.tempUnit}
          weightUnit={profile.weightUnit}
        />
      </div>

      {/* 24-Hour Rhythm */}
      <RecoveryRhythmChart rows={rhythmRows} />

      {/* Symptoms & Notes Feed */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/75 dark:shadow-none">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-white">
            <StickyNote className="h-4 w-4 text-teal-600 dark:text-teal-300" />
            Symptoms & Recovery Notes
          </h3>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            {recentSymptomsAndNotes.length} in last {days}d
          </span>
        </div>
        {recentSymptomsAndNotes.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            No symptoms or notes logged in the last {days} days.
          </p>
        ) : (
          <ul className="space-y-2">
            {recentSymptomsAndNotes.map((ev) => (
              <li
                key={ev.id}
                className={`flex items-start justify-between gap-3 rounded-xl border px-3 py-2 text-xs ${
                  ev.isWarningSign
                    ? "border-rose-300 bg-rose-50 dark:border-rose-500/40 dark:bg-rose-950/30"
                    : "border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950/60"
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 font-medium text-slate-900 dark:text-slate-100">
                    {ev.isWarningSign && (
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-rose-600 dark:text-rose-400" />
                    )}
                    <span>
                      {ev.eventType === "symptom"
                        ? (ev.symptomTags ?? []).join(", ")
                        : ev.notes?.trim() || "Note"}
                    </span>
                  </div>
                  {ev.eventType === "symptom" && ev.notes && (
                    <div className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-400">
                      {ev.notes}
                    </div>
                  )}
                </div>
                <span className="shrink-0 text-[11px] text-slate-500 dark:text-slate-400">
                  {new Date(ev.startedAt).toLocaleDateString([], {
                    month: "short",
                    day: "numeric",
                  })}{" "}
                  · {formatTimeShort(ev.startedAt)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
