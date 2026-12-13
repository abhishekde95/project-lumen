"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, Cloud, LogIn, Sparkles, UserCheck } from "lucide-react";
import { QuickActions } from "@/components/QuickActions";
import { RecoveryAlertBanner } from "@/components/RecoveryAlertBanner";
import { StatusHeader } from "@/components/StatusHeader";
import { SupabaseAuthModal } from "@/components/SupabaseAuthModal";
import { TimelineList } from "@/components/TimelineList";
import { getTodayHealthSummary, toLocalDayKey } from "@/lib/analytics";
import {
  computeDashboardStatus,
  formatSteps,
  formatVolume,
  getPostpartumDay,
} from "@/lib/healthStatus";
import { useLumenStore } from "@/lib/store";

export default function TodayPage() {
  const {
    ready,
    profile,
    events,
    supabaseConfigured,
    supabaseActive,
    membershipStatus,
    syncStatus,
    syncNow,
    updateProfile,
    loadDemoData,
  } = useLumenStore();

  const [nowMs, setNowMs] = useState(() => Date.now());
  const [toast, setToast] = useState<string | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 15000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(id);
  }, [toast]);

  const status = useMemo(
    () => computeDashboardStatus(events, profile, nowMs),
    [events, profile, nowMs]
  );

  const todaySummary = useMemo(
    () => getTodayHealthSummary(events, profile, new Date(nowMs)),
    [events, profile, nowMs]
  );

  const postpartumDay = useMemo(
    () => getPostpartumDay(profile.deliveryDate, nowMs),
    [profile.deliveryDate, nowMs]
  );

  const todayKey = toLocalDayKey(new Date(nowMs));
  const todayEvents = useMemo(
    () => events.filter((ev) => toLocalDayKey(new Date(ev.startedAt)) === todayKey),
    [events, todayKey]
  );

  if (!ready) {
    return (
      <div className="py-16 text-center text-sm text-slate-500 dark:text-slate-400">
        Loading Project Lumen...
      </div>
    );
  }

  const activeSyncError = syncStatus?.startsWith("Sync error:") ? syncStatus : null;

  return (
    <div className="space-y-5">
      {/* Top Bar */}
      <header className="flex items-center justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
              {profile.name}
            </h1>
            {postpartumDay !== null && (
              <span className="rounded-full bg-teal-100 px-2.5 py-0.5 text-[11px] font-semibold text-teal-800 dark:bg-teal-500/20 dark:text-teal-200">
                Day {postpartumDay} Postpartum
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {new Date(nowMs).toLocaleDateString([], {
              weekday: "long",
              month: "short",
              day: "numeric",
            })}{" "}
            · {supabaseActive ? "Live Cloud Sync" : "Local Device Mode"}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {supabaseConfigured && !supabaseActive && (
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="flex items-center gap-1.5 rounded-full bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm active:scale-95 dark:bg-teal-400 dark:text-slate-950"
            >
              <LogIn className="h-3.5 w-3.5" />
              Sign In
            </button>
          )}
          {supabaseActive && (
            <Link
              href="/settings"
              title="Supabase Cloud Sync Active"
              className="flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-1.5 text-xs font-medium text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-200"
            >
              <Cloud className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Synced</span>
            </Link>
          )}
          <button
            type="button"
            onClick={() => {
              const nextActive = profile.partnerName?.trim() || "Partner";
              const nextPartner = profile.loggerName.trim() || "Mom";
              updateProfile({
                loggerName: nextActive,
                partnerName: nextPartner,
              });
            }}
            className="flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:shadow-none"
          >
            <UserCheck className="h-3.5 w-3.5 text-teal-600 dark:text-teal-300" />
            {profile.loggerName}
          </button>
        </div>
      </header>

      {/* Unlinked Supabase member notice */}
      {supabaseActive && membershipStatus === "unlinked" && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-3.5 text-xs dark:border-amber-500/40 dark:bg-amber-950/30">
          <div className="flex items-start justify-between gap-2.5">
            <div className="space-y-1">
              <div className="font-semibold text-amber-900 dark:text-amber-200">
                Finish Linking Your Supabase Account
              </div>
              <p className="text-amber-800/90 dark:text-amber-300/90">
                You are signed in, but your email isn&apos;t in{" "}
                <code className="font-mono">public.profile_members</code> yet. Open Settings to
                copy the 1-line SQL snippet.
              </p>
            </div>
            <Link
              href="/settings"
              className="shrink-0 rounded-lg bg-amber-500 px-2.5 py-1.5 text-[11px] font-semibold text-slate-950"
            >
              Open Settings
            </Link>
          </div>
        </div>
      )}

      {/* Cloud Sync Error Banner */}
      {activeSyncError && (
        <div className="rounded-2xl border border-rose-300 bg-rose-50 p-3.5 text-xs dark:border-rose-500/40 dark:bg-rose-950/30">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
            <div className="min-w-0 flex-1 space-y-1">
              <div className="font-semibold text-rose-900 dark:text-rose-200">
                Cloud sync failed (kept safely on this device)
              </div>
              <p className="break-words text-rose-800/90 dark:text-rose-300/90">
                {activeSyncError}
              </p>
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => void syncNow()}
                  className="rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-semibold text-white dark:bg-rose-500 dark:text-slate-950"
                >
                  Retry Sync
                </button>
                <Link
                  href="/settings"
                  className="rounded-lg border border-rose-300 bg-white px-2.5 py-1 text-[11px] font-medium text-rose-800 dark:border-rose-500/40 dark:bg-slate-900 dark:text-rose-200"
                >
                  Open Settings
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Postpartum Clinical Safety Banner (conditional) */}
      <RecoveryAlertBanner status={status} />

      {/* First-run helper banner */}
      {events.length === 0 && (
        <div className="rounded-2xl border border-teal-300 bg-teal-50 p-4 dark:border-teal-500/35 dark:bg-teal-950/25">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-teal-900 dark:text-teal-200">
                Welcome to Project Lumen
              </h2>
              <p className="mt-1 text-xs text-slate-700 dark:text-slate-300">
                Track blood pressure, BP medications, water, steps, sleep, and postpartum recovery
                vitals in seconds—or load 10 days of sample history to preview Trends and the
                OB-GYN Checkup Report.
              </p>
            </div>
            <Sparkles className="h-5 w-5 shrink-0 text-teal-600 dark:text-teal-300" />
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                loadDemoData();
                setToast("Loaded 10 days of sample postpartum data");
              }}
              className="rounded-xl bg-teal-600 px-3.5 py-2 text-xs font-semibold text-white dark:bg-teal-400 dark:text-slate-950"
            >
              Load 10-Day Sample History
            </button>
            <Link
              href="/settings"
              className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              Customize Med Schedule
            </Link>
          </div>
        </div>
      )}

      {/* Status Header */}
      <StatusHeader status={status} todaySummary={todaySummary} profile={profile} nowMs={nowMs} />

      {/* Quick Actions */}
      <QuickActions status={status} nowMs={nowMs} onToast={setToast} />

      {/* Today Totals Bar */}
      <section className="grid grid-cols-2 gap-2.5 rounded-2xl border border-slate-200 bg-white p-3 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900/50 dark:shadow-none sm:grid-cols-4">
        <div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">Avg BP Today</div>
          <div className="text-sm font-semibold text-rose-700 dark:text-rose-300">
            {todaySummary.avgSystolic != null && todaySummary.avgDiastolic != null
              ? `${todaySummary.avgSystolic}/${todaySummary.avgDiastolic}`
              : "—"}
          </div>
        </div>
        <div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">Water Today</div>
          <div className="text-sm font-semibold text-sky-700 dark:text-sky-300">
            {formatVolume(todaySummary.waterMl, profile.volumeUnit)}
          </div>
        </div>
        <div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">Steps Today</div>
          <div className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">
            {formatSteps(todaySummary.steps)}
          </div>
        </div>
        <div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">Sleep Today</div>
          <div className="text-sm font-semibold text-indigo-700 dark:text-indigo-300">
            {todaySummary.totalSleepHours} hrs
          </div>
        </div>
      </section>

      {/* Today's Timeline */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
            Today&apos;s Timeline
          </h2>
          <Link href="/trends" className="text-xs font-medium text-teal-700 dark:text-teal-300">
            View {events.length} total logs →
          </Link>
        </div>
        <TimelineList events={todayEvents} />
      </section>

      {/* Toast confirmation */}
      {toast && (
        <div className="fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-full border border-slate-300 bg-slate-900 px-4 py-2 text-xs font-medium text-teal-200 shadow-lg dark:border-slate-700">
          {toast}
        </div>
      )}

      {/* Supabase Sign-In Modal */}
      <SupabaseAuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={(msg) => setToast(msg)}
      />
    </div>
  );
}
