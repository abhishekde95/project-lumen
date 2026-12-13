"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Check,
  ClipboardCopy,
  Download,
  Printer,
} from "lucide-react";
import { computeDailyHealthTrends, getScheduledBpDoseCount } from "@/lib/analytics";
import {
  bleedingFlowLabel,
  bpCategoryMeta,
  classifyBp,
  formatDistance,
  formatSlotTime,
  formatTemp,
  formatTimeShort,
  formatVolume,
  formatWeight,
  getPostpartumDay,
  isFeverTemp,
  mlToOz,
  MOOD_LABELS,
} from "@/lib/healthStatus";
import { useLumenStore } from "@/lib/store";

type ReportWindow = 7 | 14 | 30 | "all";

export default function CheckupReportPage() {
  const { ready, profile, events } = useLumenStore();
  const [range, setRange] = useState<ReportWindow>(14);
  const [copied, setCopied] = useState(false);

  const postpartumDay = useMemo(
    () => getPostpartumDay(profile.deliveryDate),
    [profile.deliveryDate]
  );

  const effectiveDays = useMemo(() => {
    if (range !== "all") return range;
    if (postpartumDay !== null) return Math.max(7, Math.min(90, postpartumDay + 1));
    return 30;
  }, [range, postpartumDay]);

  const filteredEvents = useMemo(() => {
    if (range === "all") return events;
    const cutoff = Date.now() - range * 86400000;
    return events.filter((e) => new Date(e.startedAt).getTime() >= cutoff);
  }, [events, range]);

  const bpEvents = useMemo(
    () =>
      filteredEvents.filter(
        (e) => e.eventType === "bp" && e.systolic != null && e.diastolic != null
      ),
    [filteredEvents]
  );

  const medEvents = useMemo(
    () => filteredEvents.filter((e) => e.eventType === "medication"),
    [filteredEvents]
  );

  const warningEvents = useMemo(
    () =>
      filteredEvents.filter(
        (e) =>
          (e.eventType === "symptom" && e.isWarningSign) ||
          (e.eventType === "temp" && isFeverTemp(e.tempC)) ||
          (e.eventType === "bleeding" && e.bleedingFlow === "heavy" && e.hasClots)
      ),
    [filteredEvents]
  );

  const noteEvents = useMemo(
    () => filteredEvents.filter((e) => e.eventType === "note"),
    [filteredEvents]
  );

  const dailySummary = useMemo(
    () => computeDailyHealthTrends(filteredEvents, profile, effectiveDays),
    [filteredEvents, profile, effectiveDays]
  );

  const stats = useMemo(() => {
    const bpCount = bpEvents.length;
    const avgSys =
      bpCount > 0
        ? Math.round(bpEvents.reduce((a, e) => a + (e.systolic ?? 0), 0) / bpCount)
        : null;
    const avgDia =
      bpCount > 0
        ? Math.round(bpEvents.reduce((a, e) => a + (e.diastolic ?? 0), 0) / bpCount)
        : null;
    const minSys = bpCount > 0 ? Math.min(...bpEvents.map((e) => e.systolic!)) : null;
    const maxSys = bpCount > 0 ? Math.max(...bpEvents.map((e) => e.systolic!)) : null;
    const minDia = bpCount > 0 ? Math.min(...bpEvents.map((e) => e.diastolic!)) : null;
    const maxDia = bpCount > 0 ? Math.max(...bpEvents.map((e) => e.diastolic!)) : null;

    const highCount = bpEvents.filter((e) => {
      const cat = classifyBp(e.systolic!, e.diastolic!);
      return cat === "high" || cat === "severe";
    }).length;
    const severeCount = bpEvents.filter(
      (e) => classifyBp(e.systolic!, e.diastolic!) === "severe"
    ).length;

    const activeDays = dailySummary.filter(
      (d) =>
        d.bpCount > 0 ||
        d.bpMedsTaken > 0 ||
        d.waterMl > 0 ||
        d.walkMins > 0 ||
        d.totalSleepHours > 0
    );
    const denom = Math.max(1, activeDays.length);
    const scheduledPerDay = getScheduledBpDoseCount(profile);
    const bpMedsTaken = medEvents.filter((e) => e.isBpMed).length;
    const bpMedsExpected = activeDays.length * scheduledPerDay;
    const adherencePct =
      bpMedsExpected > 0 ? Math.min(100, Math.round((bpMedsTaken / bpMedsExpected) * 100)) : null;

    const avgWaterMl = dailySummary.reduce((a, d) => a + d.waterMl, 0) / denom;
    const avgWalkMins = Math.round(dailySummary.reduce((a, d) => a + d.walkMins, 0) / denom);
    const avgSleepHrs =
      Math.round((dailySummary.reduce((a, d) => a + d.totalSleepHours, 0) / denom) * 10) / 10;

    const painEvents = filteredEvents.filter((e) => e.eventType === "pain" && e.painScore != null);
    const avgPain =
      painEvents.length > 0
        ? (painEvents.reduce((a, e) => a + e.painScore!, 0) / painEvents.length).toFixed(1)
        : null;

    const tempEvents = filteredEvents.filter((e) => e.eventType === "temp" && e.tempC != null);
    const peakTempC =
      tempEvents.length > 0 ? Math.max(...tempEvents.map((e) => e.tempC!)) : null;

    const latestWeight =
      filteredEvents.find((e) => e.eventType === "weight" && e.weightKg != null) ?? null;
    const latestBleeding = filteredEvents.find((e) => e.eventType === "bleeding") ?? null;

    const moodEvents = filteredEvents.filter((e) => e.eventType === "mood" && e.moodScore != null);
    const avgMood =
      moodEvents.length > 0
        ? (moodEvents.reduce((a, e) => a + e.moodScore!, 0) / moodEvents.length).toFixed(1)
        : null;

    return {
      bpCount,
      avgBp: avgSys != null && avgDia != null ? `${avgSys}/${avgDia} mmHg` : "No readings",
      bpRange:
        minSys != null && maxSys != null && minDia != null && maxDia != null
          ? `${minSys}–${maxSys} / ${minDia}–${maxDia}`
          : "—",
      highCount,
      severeCount,
      bpMedsTaken,
      adherencePct,
      avgWater:
        profile.volumeUnit === "oz"
          ? `${mlToOz(avgWaterMl)} oz/day`
          : `${Math.round(avgWaterMl)} ml/day`,
      avgWalkMins,
      avgSleepHrs,
      avgPain,
      peakTempC,
      latestWeight,
      latestBleeding,
      avgMood,
    };
  }, [bpEvents, medEvents, filteredEvents, dailySummary, profile]);

  const activeBpMeds = profile.medications.filter((m) => m.active && m.isBpMed);
  const activeOtherMeds = profile.medications.filter((m) => m.active && !m.isBpMed);

  const buildPortalSummaryText = () => {
    const lines: string[] = [
      `POSTPARTUM HEALTH SUMMARY — ${profile.name}`,
      `Delivery Date: ${profile.deliveryDate}${
        postpartumDay !== null ? ` (Day ${postpartumDay} Postpartum)` : ""
      }`,
      `Window: ${range === "all" ? "All logged history" : `Last ${range} days`}`,
      "",
      `BLOOD PRESSURE (${stats.bpCount} readings):`,
      `- Average BP: ${stats.avgBp} (Range: ${stats.bpRange})`,
      `- Readings >= 140/90: ${stats.highCount} | Readings >= 160/110: ${stats.severeCount}`,
      "",
      `BP MEDICATIONS:`,
      ...(activeBpMeds.length > 0
        ? activeBpMeds.map(
            (m) =>
              `- ${m.name} ${m.dose} (${m.times.map(formatSlotTime).join(", ")})`
          )
        : ["- None configured"]),
      `- Logged BP doses: ${stats.bpMedsTaken}${
        stats.adherencePct != null ? ` (${stats.adherencePct}% adherence)` : ""
      }`,
      ...(activeOtherMeds.length > 0
        ? [
            "",
            "OTHER POSTPARTUM MEDS / SUPPLEMENTS:",
            ...activeOtherMeds.map(
              (m) =>
                `- ${m.name} ${m.dose} (${m.times.map(formatSlotTime).join(", ")})`
            ),
          ]
        : []),
      "",
      `DAILY RECOVERY AVERAGES:`,
      `- Water: ${stats.avgWater} | Walks: ${stats.avgWalkMins} min/day | Sleep: ${stats.avgSleepHrs} hrs/day`,
      `- Pain avg: ${stats.avgPain ? `${stats.avgPain}/10` : "—"} | Mood avg: ${
        stats.avgMood ? `${stats.avgMood}/5` : "—"
      }`,
      `- Peak Temp: ${
        stats.peakTempC != null ? formatTemp(stats.peakTempC, profile.tempUnit) : "—"
      } | Latest Weight: ${
        stats.latestWeight?.weightKg != null
          ? formatWeight(stats.latestWeight.weightKg, profile.weightUnit)
          : "—"
      } | Latest Lochia: ${
        stats.latestBleeding
          ? `${bleedingFlowLabel(stats.latestBleeding.bleedingFlow)}${
              stats.latestBleeding.hasClots ? " (clots)" : ""
            }`
          : "—"
      }`,
    ];

    if (warningEvents.length > 0) {
      lines.push("", "FLAGGED SYMPTOMS / ALERTS:");
      for (const ev of warningEvents.slice(0, 10)) {
        const dt = `${new Date(ev.startedAt).toLocaleDateString()} ${formatTimeShort(ev.startedAt)}`;
        if (ev.eventType === "symptom") {
          lines.push(`- ${dt}: ${(ev.symptomTags ?? []).join(", ")}${ev.notes ? ` — ${ev.notes}` : ""}`);
        } else if (ev.eventType === "temp") {
          lines.push(`- ${dt}: Fever ${formatTemp(ev.tempC, profile.tempUnit)}`);
        } else if (ev.eventType === "bleeding") {
          lines.push(`- ${dt}: Heavy bleeding with clots`);
        }
      }
    }

    if (bpEvents.length > 0) {
      lines.push("", "RECENT BP READINGS (newest first):");
      for (const ev of bpEvents.slice(0, 14)) {
        const dt = `${new Date(ev.startedAt).toLocaleDateString([], {
          month: "short",
          day: "numeric",
        })} ${formatTimeShort(ev.startedAt)}`;
        lines.push(
          `- ${dt}: ${ev.systolic}/${ev.diastolic} mmHg${
            ev.pulse ? ` (HR ${ev.pulse})` : ""
          }${ev.notes ? ` — ${ev.notes}` : ""}`
        );
      }
    }

    return lines.join("\n");
  };

  const handleCopyPortal = () => {
    void navigator.clipboard?.writeText(buildPortalSummaryText());
    setCopied(true);
    setTimeout(() => setCopied(false), 2400);
  };

  const handleExportCsv = () => {
    const headers = [
      "started_at",
      "ended_at",
      "event_type",
      "systolic",
      "diastolic",
      "pulse",
      "bp_arm",
      "bp_posture",
      "med_name",
      "med_dose",
      "is_bp_med",
      "water",
      "walk_distance",
      "pain_score",
      "pain_site",
      "temperature",
      "weight",
      "bleeding_flow",
      "has_clots",
      "mood_score",
      "symptoms",
      "warning_sign",
      "logged_by",
      "notes",
    ];
    const rows = filteredEvents.map((e) => [
      e.startedAt,
      e.endedAt ?? "",
      e.eventType,
      e.systolic ?? "",
      e.diastolic ?? "",
      e.pulse ?? "",
      e.bpArm ?? "",
      e.bpPosture ?? "",
      JSON.stringify(e.medName ?? ""),
      JSON.stringify(e.medDose ?? ""),
      e.isBpMed != null ? String(e.isBpMed) : "",
      e.amountMl ? formatVolume(e.amountMl, profile.volumeUnit) : "",
      e.distanceKm ? formatDistance(e.distanceKm, profile.distanceUnit) : "",
      e.painScore ?? "",
      JSON.stringify(e.painSite ?? ""),
      e.tempC != null ? formatTemp(e.tempC, profile.tempUnit) : "",
      e.weightKg != null ? formatWeight(e.weightKg, profile.weightUnit) : "",
      e.bleedingFlow ?? "",
      e.hasClots != null ? String(e.hasClots) : "",
      e.moodScore ?? "",
      JSON.stringify((e.symptomTags ?? []).join("; ")),
      e.isWarningSign != null ? String(e.isWarningSign) : "",
      JSON.stringify(e.loggedBy ?? ""),
      JSON.stringify(e.notes ?? ""),
    ]);

    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `lumen-postpartum-checkup-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!ready) {
    return (
      <div className="py-16 text-center text-sm text-slate-500 dark:text-slate-400">
        Loading checkup report...
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Screen-only Controls Header */}
      <header className="no-print space-y-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            OB-GYN Checkup Report
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Print as PDF, copy for MyChart / patient portal, or export CSV for your postpartum visit
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {([7, 14, 30, "all"] as const).map((opt) => (
              <button
                key={String(opt)}
                type="button"
                onClick={() => setRange(opt)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  range === opt
                    ? "bg-teal-600 text-white dark:bg-teal-400 dark:text-slate-950"
                    : "border border-slate-200 bg-white text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
                }`}
              >
                {opt === "all" ? "All History" : `Last ${opt}d`}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleCopyPortal}
              className="flex items-center gap-1.5 rounded-xl border border-teal-400 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-900 dark:border-teal-500/40 dark:bg-teal-500/15 dark:text-teal-200"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <ClipboardCopy className="h-3.5 w-3.5" />}
              {copied ? "Copied!" : "Copy Portal Summary"}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white dark:bg-slate-100 dark:text-slate-950"
            >
              <Printer className="h-3.5 w-3.5" /> Print / PDF
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <Download className="h-3.5 w-3.5" /> CSV
            </button>
          </div>
        </div>
      </header>

      {/* Printable Clinical Summary Header */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/75 dark:shadow-none">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-3 dark:border-slate-800">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wide text-teal-700 dark:text-teal-300">
              Project Lumen · Postpartum Clinical Checkup Summary
            </div>
            <h2 className="mt-0.5 text-lg font-bold text-slate-900 dark:text-white">
              {profile.name}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Delivery Date: {profile.deliveryDate}
              {postpartumDay !== null ? ` · Day ${postpartumDay} Postpartum` : ""} · Window:{" "}
              {range === "all" ? "All History" : `Last ${range} Days`}
            </p>
          </div>
          <div className="text-right text-xs text-slate-500 dark:text-slate-400">
            Generated {new Date().toLocaleDateString()}
          </div>
        </div>

        {/* Summary KPI Grid */}
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-950/70">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              Avg BP ({stats.bpCount} checks)
            </div>
            <div className="mt-0.5 text-base font-bold text-rose-700 dark:text-rose-300">
              {stats.avgBp}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              Range: {stats.bpRange}
            </div>
          </div>

          <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-950/70">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              Elevated / High Flags
            </div>
            <div className="mt-0.5 text-base font-bold text-orange-700 dark:text-orange-300">
              {stats.highCount} ≥140/90
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              {stats.severeCount} severe (≥160/110)
            </div>
          </div>

          <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-950/70">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">BP Medication</div>
            <div className="mt-0.5 text-base font-bold text-teal-700 dark:text-teal-300">
              {stats.adherencePct != null ? `${stats.adherencePct}% adherence` : `${stats.bpMedsTaken} doses`}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              {activeBpMeds.length > 0
                ? activeBpMeds.map((m) => `${m.name} ${m.dose}`).join(", ")
                : "No scheduled BP med"}
            </div>
          </div>

          <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-950/70">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">Daily Averages</div>
            <div className="mt-0.5 text-sm font-bold text-slate-900 dark:text-white">
              {stats.avgWater}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              Walk {stats.avgWalkMins}m · Sleep {stats.avgSleepHrs}h
            </div>
          </div>
        </div>

        {/* Recovery Vitals Row */}
        <div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-5">
          <div className="rounded-lg border border-slate-200 px-2.5 py-2 dark:border-slate-800">
            <span className="text-slate-500 dark:text-slate-400">Avg Pain: </span>
            <strong className="text-slate-900 dark:text-white">
              {stats.avgPain ? `${stats.avgPain}/10` : "—"}
            </strong>
          </div>
          <div className="rounded-lg border border-slate-200 px-2.5 py-2 dark:border-slate-800">
            <span className="text-slate-500 dark:text-slate-400">Peak Temp: </span>
            <strong className="text-slate-900 dark:text-white">
              {stats.peakTempC != null ? formatTemp(stats.peakTempC, profile.tempUnit) : "—"}
            </strong>
          </div>
          <div className="rounded-lg border border-slate-200 px-2.5 py-2 dark:border-slate-800">
            <span className="text-slate-500 dark:text-slate-400">Weight: </span>
            <strong className="text-slate-900 dark:text-white">
              {stats.latestWeight?.weightKg != null
                ? formatWeight(stats.latestWeight.weightKg, profile.weightUnit)
                : "—"}
            </strong>
          </div>
          <div className="rounded-lg border border-slate-200 px-2.5 py-2 dark:border-slate-800">
            <span className="text-slate-500 dark:text-slate-400">Lochia: </span>
            <strong className="text-slate-900 dark:text-white">
              {stats.latestBleeding
                ? `${bleedingFlowLabel(stats.latestBleeding.bleedingFlow)}${
                    stats.latestBleeding.hasClots ? " (clots)" : ""
                  }`
                : "—"}
            </strong>
          </div>
          <div className="rounded-lg border border-slate-200 px-2.5 py-2 dark:border-slate-800">
            <span className="text-slate-500 dark:text-slate-400">Avg Mood: </span>
            <strong className="text-slate-900 dark:text-white">
              {stats.avgMood
                ? `${stats.avgMood}/5 (${MOOD_LABELS[Math.round(Number(stats.avgMood))]?.short ?? ""})`
                : "—"}
            </strong>
          </div>
        </div>
      </section>

      {/* Flagged Warning Symptoms / Fever / Clots */}
      {warningEvents.length > 0 && (
        <section className="rounded-2xl border border-rose-300 bg-rose-50 p-4 dark:border-rose-500/40 dark:bg-rose-950/30">
          <h3 className="flex items-center gap-1.5 text-sm font-semibold text-rose-900 dark:text-rose-200">
            <AlertTriangle className="h-4 w-4" /> Flagged Symptoms & Alerts ({warningEvents.length})
          </h3>
          <ul className="mt-2 space-y-1.5 text-xs text-rose-900/90 dark:text-rose-200/90">
            {warningEvents.map((ev) => (
              <li key={ev.id} className="flex items-start justify-between gap-3">
                <span>
                  {ev.eventType === "symptom"
                    ? `${(ev.symptomTags ?? []).join(", ")}${ev.notes ? ` — ${ev.notes}` : ""}`
                    : ev.eventType === "temp"
                    ? `Fever: ${formatTemp(ev.tempC, profile.tempUnit)}`
                    : "Heavy bleeding with clots"}
                </span>
                <span className="shrink-0 opacity-75">
                  {new Date(ev.startedAt).toLocaleDateString([], {
                    month: "short",
                    day: "numeric",
                  })}{" "}
                  · {formatTimeShort(ev.startedAt)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Blood Pressure Readings Table */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/75 dark:shadow-none">
        <h3 className="mb-3 text-sm font-semibold text-slate-900 dark:text-white">
          Blood Pressure Log ({bpEvents.length})
        </h3>
        {bpEvents.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            No blood pressure readings logged in this window.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="py-2 pr-3 font-medium">Date & Time</th>
                  <th className="py-2 pr-3 font-medium">BP (mmHg)</th>
                  <th className="py-2 pr-3 font-medium">Pulse</th>
                  <th className="py-2 pr-3 font-medium">Status</th>
                  <th className="py-2 pr-3 font-medium">Details</th>
                  <th className="py-2 font-medium">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {bpEvents.map((ev) => {
                  const cat = classifyBp(ev.systolic!, ev.diastolic!);
                  const meta = bpCategoryMeta(cat);
                  return (
                    <tr key={ev.id}>
                      <td className="whitespace-nowrap py-2 pr-3 text-slate-700 dark:text-slate-300">
                        {new Date(ev.startedAt).toLocaleDateString([], {
                          month: "short",
                          day: "numeric",
                        })}{" "}
                        · {formatTimeShort(ev.startedAt)}
                      </td>
                      <td className="whitespace-nowrap py-2 pr-3 font-semibold text-slate-900 dark:text-white">
                        {ev.systolic}/{ev.diastolic}
                      </td>
                      <td className="whitespace-nowrap py-2 pr-3 text-slate-600 dark:text-slate-400">
                        {ev.pulse ? `${ev.pulse} bpm` : "—"}
                      </td>
                      <td className="whitespace-nowrap py-2 pr-3">
                        <span className={`rounded-full px-2 py-0.5 text-[10px] ${meta.badgeClass}`}>
                          {meta.shortLabel}
                        </span>
                      </td>
                      <td className="whitespace-nowrap py-2 pr-3 capitalize text-slate-500 dark:text-slate-400">
                        {[ev.bpArm ? `${ev.bpArm} arm` : null, ev.bpPosture]
                          .filter(Boolean)
                          .join(" · ") || "—"}
                      </td>
                      <td className="py-2 text-slate-600 dark:text-slate-300">
                        {ev.notes || "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* OB-GYN Notes & Questions */}
      {noteEvents.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/75 dark:shadow-none">
          <h3 className="mb-2 text-sm font-semibold text-slate-900 dark:text-white">
            Recovery Notes & Doctor Questions ({noteEvents.length})
          </h3>
          <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
            {noteEvents.map((ev) => (
              <li key={ev.id} className="flex items-start justify-between gap-3">
                <span>{ev.notes}</span>
                <span className="shrink-0 text-slate-500 dark:text-slate-400">
                  {new Date(ev.startedAt).toLocaleDateString([], {
                    month: "short",
                    day: "numeric",
                  })}{" "}
                  · {formatTimeShort(ev.startedAt)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
