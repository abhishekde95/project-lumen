"use client";

import { Droplets, Footprints, HeartPulse, Moon, Pill } from "lucide-react";
import {
  bpCategoryMeta,
  diffMinutes,
  formatDuration,
  formatSlotTime,
  formatTemp,
  formatTimeShort,
  formatVolume,
  MOOD_LABELS,
  type DashboardStatus,
} from "@/lib/healthStatus";
import type { DailyHealthTrendPoint, HealthProfile } from "@/lib/types";

interface Props {
  status: DashboardStatus;
  todaySummary: DailyHealthTrendPoint;
  profile: HealthProfile;
  nowMs: number;
}

export function StatusHeader({ status, todaySummary, profile, nowMs }: Props) {
  const bpMeta = status.latestBpCategory ? bpCategoryMeta(status.latestBpCategory) : null;
  const waterPct = Math.min(
    100,
    Math.round((todaySummary.waterMl / Math.max(1, profile.waterGoalMl)) * 100)
  );
  const walkPct = Math.min(
    100,
    Math.round((todaySummary.walkMins / Math.max(1, profile.walkGoalMins)) * 100)
  );

  const activeTimer = status.activeSleep ?? status.activeWalk;
  const activeTimerMins = activeTimer ? diffMinutes(activeTimer.startedAt, nowMs) : 0;

  return (
    <section className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
      {/* 1. Latest Blood Pressure */}
      <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-slate-900/75 dark:shadow-none">
        <div className="flex items-center justify-between text-xs font-medium text-rose-700 dark:text-rose-300">
          <span className="flex items-center gap-1.5">
            <HeartPulse className="h-3.5 w-3.5" /> Blood Pressure
          </span>
          {bpMeta && (
            <span className={`rounded-full px-2 py-0.5 text-[10px] ${bpMeta.badgeClass}`}>
              {bpMeta.shortLabel}
            </span>
          )}
        </div>
        <div className="mt-1.5 flex items-baseline gap-2">
          <span className="text-xl font-bold text-slate-900 dark:text-white">
            {status.latestBp
              ? `${status.latestBp.systolic}/${status.latestBp.diastolic}`
              : "—"}
          </span>
          {status.latestBp?.pulse != null && (
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {status.latestBp.pulse} bpm
            </span>
          )}
        </div>
        <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          {status.latestBp && status.minsSinceLastBp !== null
            ? `${formatDuration(status.minsSinceLastBp)} ago (${formatTimeShort(
                status.latestBp.startedAt
              )})`
            : "Log first reading below"}
        </div>
        <div className="mt-2 text-[11px] font-medium text-slate-500 dark:text-slate-400">
          {status.nextBpCheckLabel}
        </div>
      </div>

      {/* 2. BP Medication Adherence Today */}
      <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-slate-900/75 dark:shadow-none">
        <div className="flex items-center justify-between text-xs font-medium text-teal-700 dark:text-teal-300">
          <span className="flex items-center gap-1.5">
            <Pill className="h-3.5 w-3.5" /> BP Meds Today
          </span>
          {status.bpMedsScheduledToday > 0 &&
            status.bpMedsTakenToday >= status.bpMedsScheduledToday && (
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
                Done
              </span>
            )}
        </div>
        <div className="mt-1.5 text-xl font-bold text-slate-900 dark:text-white">
          {status.bpMedsScheduledToday > 0
            ? `${status.bpMedsTakenToday} / ${status.bpMedsScheduledToday} doses`
            : `${todaySummary.bpMedsTaken} logged`}
        </div>
        <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          {status.nextDueBpMed
            ? `${status.nextDueBpMed.med.name} ${status.nextDueBpMed.med.dose}`
            : status.bpMedsScheduledToday > 0
            ? "All scheduled BP doses taken"
            : "Configure schedule in Settings"}
        </div>
        <div
          className={`mt-2 text-[11px] font-medium ${
            status.nextDueBpMed?.isDueNow
              ? "text-amber-700 dark:text-amber-300"
              : "text-slate-500 dark:text-slate-400"
          }`}
        >
          {status.nextDueBpMed
            ? status.nextDueBpMed.isDueNow
              ? `Due now (${formatSlotTime(status.nextDueBpMed.slotTime)})`
              : `Next at ${formatSlotTime(status.nextDueBpMed.slotTime)}`
            : "On schedule today"}
        </div>
      </div>

      {/* 3. Hydration & Walks */}
      <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-slate-900/75 dark:shadow-none">
        <div className="flex items-center justify-between text-xs font-medium text-sky-700 dark:text-sky-300">
          <span className="flex items-center gap-1.5">
            <Droplets className="h-3.5 w-3.5" /> Water & Walks
          </span>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">{waterPct}%</span>
        </div>
        <div className="mt-1.5 flex items-baseline justify-between gap-2">
          <span className="text-lg font-bold text-slate-900 dark:text-white">
            {formatVolume(todaySummary.waterMl, profile.volumeUnit)}
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            / {formatVolume(profile.waterGoalMl, profile.volumeUnit)}
          </span>
        </div>
        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div
            className="h-full rounded-full bg-sky-500 transition-all dark:bg-sky-400"
            style={{ width: `${waterPct}%` }}
          />
        </div>
        <div className="mt-2 flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-300">
          <span className="flex items-center gap-1 text-emerald-700 dark:text-emerald-300">
            <Footprints className="h-3 w-3" /> Walk: {todaySummary.walkMins}m /{" "}
            {profile.walkGoalMins}m
          </span>
          <span className="text-slate-400">{walkPct}%</span>
        </div>
      </div>

      {/* 4. Sleep / Active Timer & Latest Vitals */}
      <div
        className={`rounded-2xl border p-3.5 shadow-sm dark:shadow-none ${
          activeTimer
            ? "border-indigo-300 bg-indigo-50 dark:border-indigo-500/60 dark:bg-indigo-950/40"
            : "border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900/75"
        }`}
      >
        <div className="flex items-center justify-between text-xs font-medium text-indigo-700 dark:text-indigo-300">
          <span className="flex items-center gap-1.5">
            {status.activeWalk && !status.activeSleep ? (
              <Footprints className="h-3.5 w-3.5" />
            ) : (
              <Moon className="h-3.5 w-3.5" />
            )}
            {status.activeSleep
              ? "Sleeping Now"
              : status.activeWalk
              ? "Walking Now"
              : "Sleep & Check-In"}
          </span>
          {activeTimer && (
            <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200">
              LIVE
            </span>
          )}
        </div>
        <div className="mt-1.5 text-xl font-bold text-slate-900 dark:text-white">
          {activeTimer
            ? formatDuration(activeTimerMins)
            : `${todaySummary.totalSleepHours}h / ${profile.sleepGoalHours}h`}
        </div>
        <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          {activeTimer
            ? `Started at ${formatTimeShort(activeTimer.startedAt)}`
            : `Night ${todaySummary.nightSleepHours}h · Naps ${todaySummary.daySleepHours}h`}
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5 text-[10px] font-medium">
          {status.latestTemp?.tempC != null && (
            <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
              {formatTemp(status.latestTemp.tempC, profile.tempUnit)}
            </span>
          )}
          {status.latestPain?.painScore != null && (
            <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
              Pain {status.latestPain.painScore}/10
            </span>
          )}
          {status.latestMood?.moodScore != null && (
            <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
              Mood {MOOD_LABELS[status.latestMood.moodScore]?.short ?? status.latestMood.moodScore}
            </span>
          )}
        </div>
      </div>
    </section>
  );
}
