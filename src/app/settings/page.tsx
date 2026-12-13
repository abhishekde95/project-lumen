"use client";

import React, { useState } from "react";
import {
  Cloud,
  Copy,
  Download,
  HardDrive,
  Lock,
  LogIn,
  LogOut,
  Mail,
  Moon,
  Pill,
  Plus,
  RefreshCw,
  Sun,
  Trash2,
  Users,
} from "lucide-react";
import {
  formatSlotTime,
  formatTemp,
  formatVolume,
  formatWeight,
  mlToOz,
  ozToMl,
} from "@/lib/healthStatus";
import { useLumenStore } from "@/lib/store";
import type {
  DistanceUnit,
  MedicationScheduleItem,
  TempUnit,
  VolumeUnit,
  WeightUnit,
} from "@/lib/types";

export default function SettingsPage() {
  const {
    theme,
    setTheme,
    profile,
    events,
    supabaseConfigured,
    supabaseUserEmail,
    supabaseActive,
    membershipStatus,
    syncStatus,
    signInSupabase,
    sendMagicLinkSupabase,
    signOutSupabase,
    updateProfile,
    switchProfileId,
    syncNow,
    loadDemoData,
    clearAllEvents,
  } = useLumenStore();

  const [savedNotice, setSavedNotice] = useState(false);
  const [joinIdInput, setJoinIdInput] = useState("");
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const [authMode, setAuthMode] = useState<"password" | "magic">("password");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [magicSent, setMagicSent] = useState(false);

  // Add medication form
  const [newMedName, setNewMedName] = useState("");
  const [newMedDose, setNewMedDose] = useState("");
  const [newMedTimes, setNewMedTimes] = useState("08:00, 20:00");
  const [newMedIsBp, setNewMedIsBp] = useState(true);

  const handleSupabaseSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setMagicSent(false);
    setAuthBusy(true);
    if (authMode === "password") {
      const res = await signInSupabase(authEmail, authPassword);
      setAuthBusy(false);
      if (res.ok) {
        setAuthPassword("");
        setSyncNotice("Signed in — syncing with cloud.");
      } else {
        setAuthError(res.error ?? "Sign-in failed.");
      }
    } else {
      const res = await sendMagicLinkSupabase(authEmail);
      setAuthBusy(false);
      if (res.ok) {
        setMagicSent(true);
        setSyncNotice(`Magic sign-in link sent to ${authEmail}.`);
      } else {
        setAuthError(res.error ?? "Could not send sign-in link.");
      }
    }
  };

  const allowlistSql = `INSERT INTO public.profile_members (profile_id, email)\nVALUES ('${profile.id}', '${
    supabaseUserEmail ?? "mom@example.com"
  }')\nON CONFLICT DO NOTHING;`;

  const handleAddMedication = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMedName.trim()) return;
    const parsedTimes = newMedTimes
      .split(",")
      .map((s) => s.trim())
      .filter((s) => /^\d{1,2}:\d{2}$/.test(s))
      .map((s) => {
        const [h, m] = s.split(":");
        return `${h.padStart(2, "0")}:${m}`;
      });

    const item: MedicationScheduleItem = {
      id: `med-${crypto.randomUUID().slice(0, 8)}`,
      name: newMedName.trim(),
      dose: newMedDose.trim(),
      times: parsedTimes.length > 0 ? parsedTimes : ["08:00"],
      isBpMed: newMedIsBp,
      active: true,
    };

    updateProfile({ medications: [...profile.medications, item] });
    setNewMedName("");
    setNewMedDose("");
    setNewMedTimes("08:00, 20:00");
    setSavedNotice(true);
  };

  const toggleMedicationActive = (id: string) => {
    updateProfile({
      medications: profile.medications.map((m) =>
        m.id === id ? { ...m, active: !m.active } : m
      ),
    });
    setSavedNotice(true);
  };

  const removeMedication = (id: string) => {
    updateProfile({
      medications: profile.medications.filter((m) => m.id !== id),
    });
    setSavedNotice(true);
  };

  const exportFullCsv = () => {
    const headers = [
      "started_at",
      "ended_at",
      "event_type",
      "systolic",
      "diastolic",
      "pulse",
      "med_name",
      "med_dose",
      "is_bp_med",
      "water",
      "pain_score",
      "temperature",
      "weight",
      "bleeding_flow",
      "mood_score",
      "logged_by",
      "notes",
    ];
    const rows = events.map((e) => [
      e.startedAt,
      e.endedAt ?? "",
      e.eventType,
      e.systolic ?? "",
      e.diastolic ?? "",
      e.pulse ?? "",
      JSON.stringify(e.medName ?? ""),
      JSON.stringify(e.medDose ?? ""),
      e.isBpMed != null ? String(e.isBpMed) : "",
      e.amountMl ? formatVolume(e.amountMl, profile.volumeUnit) : "",
      e.painScore ?? "",
      e.tempC != null ? formatTemp(e.tempC, profile.tempUnit) : "",
      e.weightKg != null ? formatWeight(e.weightKg, profile.weightUnit) : "",
      e.bleedingFlow ?? "",
      e.moodScore ?? "",
      JSON.stringify(e.loggedBy ?? ""),
      JSON.stringify(e.notes ?? ""),
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `lumen-health-log-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const waterGoalDisplay =
    profile.volumeUnit === "oz" ? Math.round(mlToOz(profile.waterGoalMl)) : profile.waterGoalMl;

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">Settings & Sync</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Customize medications, daily recovery targets, units, appearance, and private cloud sync
        </p>
      </header>

      {/* Appearance */}
      <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/75 dark:shadow-none">
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Appearance</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Choose a light or AMOLED dark background for this device
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => setTheme("light")}
            aria-pressed={theme === "light"}
            className={`flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs font-semibold transition ${
              theme === "light"
                ? "bg-teal-600 text-white ring-2 ring-teal-400/60"
                : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800"
            }`}
          >
            <Sun className="h-4 w-4" /> Light Background
          </button>
          <button
            type="button"
            onClick={() => setTheme("dark")}
            aria-pressed={theme === "dark"}
            className={`flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs font-semibold transition ${
              theme === "dark"
                ? "bg-indigo-500 text-white ring-2 ring-indigo-400/60"
                : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800"
            }`}
          >
            <Moon className="h-4 w-4" /> Dark Background
          </button>
        </div>
      </section>

      {/* Medication Schedule Manager */}
      <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/75 dark:shadow-none">
        <div>
          <h2 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-white">
            <Pill className="h-4 w-4 text-teal-600 dark:text-teal-300" />
            Blood Pressure & Postpartum Medications
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Toggle active meds to show 1-tap dose buttons on Today (Labetalol, Nifedipine XL, etc.)
          </p>
        </div>

        <div className="space-y-2">
          {profile.medications.map((med) => (
            <div
              key={med.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-950/70"
            >
              <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5">
                <input
                  type="checkbox"
                  checked={med.active}
                  onChange={() => toggleMedicationActive(med.id)}
                  className="h-4 w-4 accent-teal-500"
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 font-semibold text-slate-900 dark:text-white">
                    <span>{med.name}</span>
                    {med.dose && <span className="font-normal text-slate-500">{med.dose}</span>}
                    {med.isBpMed && (
                      <span className="rounded bg-teal-500/15 px-1.5 py-0.5 text-[10px] font-bold text-teal-800 dark:text-teal-200">
                        BP Med
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Times: {med.times.map(formatSlotTime).join(" · ")}
                  </div>
                </div>
              </label>
              <button
                type="button"
                onClick={() => removeMedication(med.id)}
                aria-label={`Remove ${med.name}`}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 hover:text-rose-600 dark:hover:bg-slate-800 dark:hover:text-rose-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>

        <form
          onSubmit={handleAddMedication}
          className="space-y-2 rounded-xl border border-dashed border-slate-300 p-3 text-xs dark:border-slate-700"
        >
          <div className="font-semibold text-slate-700 dark:text-slate-300">Add Medication</div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <input
              type="text"
              required
              value={newMedName}
              onChange={(e) => setNewMedName(e.target.value)}
              placeholder="Name (e.g. Labetalol)"
              className="rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
            />
            <input
              type="text"
              value={newMedDose}
              onChange={(e) => setNewMedDose(e.target.value)}
              placeholder="Dose (e.g. 200 mg)"
              className="rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
            />
            <input
              type="text"
              value={newMedTimes}
              onChange={(e) => setNewMedTimes(e.target.value)}
              placeholder="Times 24h (08:00, 20:00)"
              className="rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
          <div className="flex items-center justify-between gap-2">
            <label className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
              <input
                type="checkbox"
                checked={newMedIsBp}
                onChange={(e) => setNewMedIsBp(e.target.checked)}
                className="accent-teal-500"
              />
              Blood Pressure Medication
            </label>
            <button
              type="submit"
              className="flex items-center gap-1 rounded-lg bg-teal-600 px-3 py-1.5 font-semibold text-white dark:bg-teal-400 dark:text-slate-950"
            >
              <Plus className="h-3.5 w-3.5" /> Add
            </button>
          </div>
        </form>
      </section>

      {/* Supabase Cloud Sync */}
      <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/75 dark:shadow-none">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            {supabaseActive ? (
              <Cloud className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            ) : supabaseConfigured ? (
              <Lock className="h-5 w-5 shrink-0 text-amber-600 dark:text-amber-300" />
            ) : (
              <HardDrive className="h-5 w-5 shrink-0 text-teal-600 dark:text-teal-300" />
            )}
            <div className="text-xs">
              <div className="font-semibold text-slate-900 dark:text-white">
                {supabaseActive
                  ? "Supabase Cloud Sync Active"
                  : supabaseConfigured
                  ? "Supabase Cloud Sync (Signed Out)"
                  : "Local Device Mode"}
              </div>
              <div className="text-slate-500 dark:text-slate-400">
                {supabaseActive
                  ? `${supabaseUserEmail} · ${syncStatus ?? "Changes sync in real time."}`
                  : supabaseConfigured
                  ? "Running privately on this device. Sign in to sync with partner or backup to Supabase."
                  : "Add NEXT_PUBLIC_SUPABASE_URL & ANON_KEY in .env.local to enable encrypted private sync."}
              </div>
            </div>
          </div>

          {supabaseActive && (
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => void syncNow()}
                className="flex items-center gap-1.5 rounded-xl border border-emerald-400 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-200"
              >
                <RefreshCw className="h-3.5 w-3.5" /> Sync Now
              </button>
              <button
                type="button"
                onClick={() => {
                  void signOutSupabase().then(() =>
                    setSyncNotice("Signed out — now in Local Device Mode.")
                  );
                }}
                className="flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <LogOut className="h-3.5 w-3.5" /> Sign Out
              </button>
            </div>
          )}
        </div>

        {supabaseConfigured && !supabaseActive && (
          <form
            onSubmit={handleSupabaseSignIn}
            className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-950/70"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-semibold text-slate-800 dark:text-slate-200">
                Supabase Member Sign In
              </div>
              <div className="flex rounded-lg bg-slate-200/80 p-0.5 text-[11px] dark:bg-slate-900">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode("password");
                    setAuthError(null);
                    setMagicSent(false);
                  }}
                  className={`rounded-md px-2 py-0.5 font-semibold ${
                    authMode === "password"
                      ? "bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white"
                      : "text-slate-600 dark:text-slate-400"
                  }`}
                >
                  Password
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode("magic");
                    setAuthError(null);
                    setMagicSent(false);
                  }}
                  className={`rounded-md px-2 py-0.5 font-semibold ${
                    authMode === "magic"
                      ? "bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white"
                      : "text-slate-600 dark:text-slate-400"
                  }`}
                >
                  Magic Link
                </button>
              </div>
            </div>

            <div className={`grid grid-cols-1 gap-2 ${authMode === "password" ? "sm:grid-cols-2" : ""}`}>
              <input
                type="email"
                required
                autoComplete="email"
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                placeholder="Authorized email"
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
              {authMode === "password" && (
                <input
                  type="password"
                  required
                  autoComplete="current-password"
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder="Password"
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              )}
            </div>
            {authError && (
              <p className="text-[11px] font-medium text-rose-700 dark:text-rose-300">
                {authError}
              </p>
            )}
            {magicSent && (
              <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                Check your inbox and open the sign-in link on this device.
              </p>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Signed-out visitors stay in Local Device Mode and cannot view cloud data.
              </p>
              <button
                type="submit"
                disabled={authBusy}
                className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white disabled:opacity-50 dark:bg-emerald-500 dark:text-slate-950"
              >
                {authMode === "password" ? (
                  <>
                    <LogIn className="h-3.5 w-3.5" /> {authBusy ? "Signing in..." : "Sign In"}
                  </>
                ) : (
                  <>
                    <Mail className="h-3.5 w-3.5" /> {authBusy ? "Sending..." : "Send Link"}
                  </>
                )}
              </button>
            </div>
          </form>
        )}

        {supabaseActive && membershipStatus === "unlinked" && (
          <div className="space-y-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs dark:border-amber-500/40 dark:bg-amber-950/30">
            <div className="font-semibold text-amber-900 dark:text-amber-200">
              Authorize this email in Supabase SQL Editor
            </div>
            <p className="text-[11px] text-amber-800 dark:text-amber-300">
              Run this SQL snippet once so Row-Level Security grants{" "}
              <strong>{supabaseUserEmail}</strong> access to this profile:
            </p>
            <pre className="overflow-x-auto rounded-lg bg-slate-900 p-2.5 font-mono text-[11px] text-teal-200">
              {allowlistSql}
            </pre>
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard?.writeText(allowlistSql);
                setSyncNotice("Copied SQL allowlist snippet.");
              }}
              className="flex items-center gap-1 rounded-lg bg-amber-500 px-2.5 py-1 text-[11px] font-semibold text-slate-950"
            >
              <Copy className="h-3 w-3" /> Copy SQL
            </button>
          </div>
        )}

        <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-950/70">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200">
              <Users className="h-3.5 w-3.5 text-teal-600 dark:text-teal-300" /> Shared Profile Sync
              ID
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard?.writeText(profile.id);
                  setSyncNotice("Copied Sync ID to clipboard.");
                }}
                className="flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <Copy className="h-3 w-3" /> Copy ID
              </button>
              <button
                type="button"
                onClick={() => {
                  const freshId = crypto.randomUUID();
                  switchProfileId(freshId, true);
                  setSyncNotice("Created new private Sync ID and moved your logs to it.");
                }}
                className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-[11px] font-medium text-amber-800 dark:border-slate-700 dark:bg-slate-900 dark:text-amber-200"
              >
                New Private ID
              </button>
            </div>
          </div>

          <div className="break-all rounded-lg bg-slate-200/70 px-2.5 py-1.5 font-mono text-[11px] text-slate-800 dark:bg-slate-900 dark:text-slate-300">
            {profile.id}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!joinIdInput.trim()) return;
              const ok = switchProfileId(joinIdInput, false);
              if (ok) {
                setSyncNotice("Joined Shared Sync ID.");
                setJoinIdInput("");
              } else {
                setSyncNotice("Invalid Sync ID (must be a valid UUID).");
              }
            }}
            className="flex gap-2 pt-1"
          >
            <input
              type="text"
              value={joinIdInput}
              onChange={(e) => setJoinIdInput(e.target.value)}
              placeholder="Paste Sync ID to link second phone..."
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-[11px] text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
            <button
              type="submit"
              className="shrink-0 rounded-lg bg-teal-600 px-3 py-1.5 text-[11px] font-semibold text-white dark:bg-teal-400 dark:text-slate-950"
            >
              Join
            </button>
          </form>

          {syncNotice && (
            <p className="text-[11px] text-emerald-700 dark:text-emerald-300">{syncNotice}</p>
          )}

          <details className="pt-1 text-[11px] text-slate-500 dark:text-slate-400">
            <summary className="cursor-pointer font-medium text-slate-700 dark:text-slate-300">
              One-time Supabase & Vercel deployment setup steps
            </summary>
            <ol className="mt-1.5 list-decimal space-y-1.5 pl-4">
              <li>
                Create a free project at <strong className="text-slate-800 dark:text-slate-200">supabase.com</strong>{" "}
                and run <code className="font-mono">supabase/schema.sql</code> in the SQL Editor.
              </li>
              <li>
                In <strong className="text-slate-800 dark:text-slate-200">Authentication → Users</strong>,
                create accounts for Mom / Partner (and optionally disable public signups).
              </li>
              <li>
                Authorize those emails by running the <code className="font-mono">INSERT INTO public.profile_members</code>{" "}
                query with your Sync ID (<code className="font-mono">{profile.id}</code>). Once authorized, signing in on a second phone auto-links this profile.
              </li>
              <li>
                In <strong className="text-slate-800 dark:text-slate-200">Vercel → Project Settings → Environment Variables</strong>{" "}
                (or local <code className="font-mono">.env.local</code>), add{" "}
                <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
                <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>, then redeploy.
              </li>
            </ol>
          </details>
        </div>
      </section>

      {/* Profile, Units & Recovery Targets */}
      <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/75 dark:shadow-none">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
          Postpartum Profile, Units & Daily Targets
        </h2>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="text-xs text-slate-600 dark:text-slate-400">
            Profile Title / Name
            <input
              type="text"
              value={profile.name}
              onChange={(e) => {
                updateProfile({ name: e.target.value });
                setSavedNotice(true);
              }}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </label>
          <label className="text-xs text-slate-600 dark:text-slate-400">
            Delivery Date
            <input
              type="date"
              value={profile.deliveryDate}
              onChange={(e) => {
                updateProfile({ deliveryDate: e.target.value });
                setSavedNotice(true);
              }}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </label>

          <label className="text-xs text-slate-600 dark:text-slate-400">
            Daily Water Goal ({profile.volumeUnit})
            <input
              type="number"
              min={1}
              value={waterGoalDisplay}
              onChange={(e) => {
                const val = Number(e.target.value) || 0;
                const ml = profile.volumeUnit === "oz" ? ozToMl(val) : Math.round(val);
                updateProfile({ waterGoalMl: Math.max(250, ml) });
                setSavedNotice(true);
              }}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </label>
          <label className="text-xs text-slate-600 dark:text-slate-400">
            Daily Walk Goal (minutes)
            <input
              type="number"
              min={5}
              max={180}
              value={profile.walkGoalMins}
              onChange={(e) => {
                updateProfile({ walkGoalMins: Number(e.target.value) || 20 });
                setSavedNotice(true);
              }}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </label>

          <label className="text-xs text-slate-600 dark:text-slate-400">
            Daily Sleep Target (hours)
            <input
              type="number"
              step="0.5"
              min={3}
              max={14}
              value={profile.sleepGoalHours}
              onChange={(e) => {
                updateProfile({ sleepGoalHours: Number(e.target.value) || 7 });
                setSavedNotice(true);
              }}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </label>
          <label className="text-xs text-slate-600 dark:text-slate-400">
            BP Check Times (24h, comma-separated)
            <input
              type="text"
              value={profile.bpCheckTimes.join(", ")}
              onChange={(e) => {
                const list = e.target.value
                  .split(",")
                  .map((s) => s.trim())
                  .filter(Boolean);
                updateProfile({ bpCheckTimes: list });
                setSavedNotice(true);
              }}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </label>

          <label className="text-xs text-slate-600 dark:text-slate-400">
            Water Unit
            <select
              value={profile.volumeUnit}
              onChange={(e) => {
                updateProfile({ volumeUnit: e.target.value as VolumeUnit });
                setSavedNotice(true);
              }}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            >
              <option value="oz">Ounces (oz)</option>
              <option value="ml">Milliliters (ml)</option>
            </select>
          </label>
          <label className="text-xs text-slate-600 dark:text-slate-400">
            Walk Distance Unit
            <select
              value={profile.distanceUnit}
              onChange={(e) => {
                updateProfile({ distanceUnit: e.target.value as DistanceUnit });
                setSavedNotice(true);
              }}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            >
              <option value="mi">Miles (mi)</option>
              <option value="km">Kilometers (km)</option>
            </select>
          </label>

          <label className="text-xs text-slate-600 dark:text-slate-400">
            Temperature Unit
            <select
              value={profile.tempUnit}
              onChange={(e) => {
                updateProfile({ tempUnit: e.target.value as TempUnit });
                setSavedNotice(true);
              }}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            >
              <option value="F">Fahrenheit (°F)</option>
              <option value="C">Celsius (°C)</option>
            </select>
          </label>
          <label className="text-xs text-slate-600 dark:text-slate-400">
            Weight Unit
            <select
              value={profile.weightUnit}
              onChange={(e) => {
                updateProfile({ weightUnit: e.target.value as WeightUnit });
                setSavedNotice(true);
              }}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            >
              <option value="lbs">Pounds (lbs)</option>
              <option value="kg">Kilograms (kg)</option>
            </select>
          </label>

          <label className="text-xs text-slate-600 dark:text-slate-400">
            Logger Label (this phone)
            <input
              type="text"
              value={profile.loggerName}
              onChange={(e) => {
                updateProfile({ loggerName: e.target.value });
                setSavedNotice(true);
              }}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </label>
          <label className="text-xs text-slate-600 dark:text-slate-400">
            Partner / Helper Label
            <input
              type="text"
              value={profile.partnerName ?? "Partner"}
              onChange={(e) => {
                updateProfile({ partnerName: e.target.value });
                setSavedNotice(true);
              }}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </label>
        </div>

        {savedNotice && (
          <p className="text-xs text-emerald-700 dark:text-emerald-300">Saved automatically.</p>
        )}
      </section>

      {/* Export & Data Controls */}
      <section className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/75 dark:shadow-none">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
          Exports & Sample Data
        </h2>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={exportFullCsv}
            className="flex items-center gap-1.5 rounded-xl bg-teal-100 px-3.5 py-2 text-xs font-semibold text-teal-900 ring-1 ring-teal-400/60 dark:bg-teal-500/20 dark:text-teal-200 dark:ring-teal-400/40"
          >
            <Download className="h-4 w-4" /> Export CSV ({events.length} rows)
          </button>
          <button
            type="button"
            onClick={loadDemoData}
            className="rounded-xl border border-slate-300 bg-slate-100 px-3.5 py-2 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            Load 10-Day Sample Data
          </button>
          <button
            type="button"
            onClick={() => {
              if (window.confirm("Clear ALL logged events on this profile?")) {
                clearAllEvents();
              }
            }}
            className="flex items-center gap-1.5 rounded-xl bg-rose-100 px-3.5 py-2 text-xs font-semibold text-rose-800 ring-1 ring-rose-400/60 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-500/30"
          >
            <Trash2 className="h-4 w-4" /> Clear All Events
          </button>
        </div>
      </section>
    </div>
  );
}
