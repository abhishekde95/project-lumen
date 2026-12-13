"use client";

import Link from "next/link";
import { AlertTriangle, ShieldAlert } from "lucide-react";
import { formatTemp, formatTimeShort, type DashboardStatus } from "@/lib/healthStatus";
import type { HealthProfile } from "@/lib/types";

interface Props {
  status: DashboardStatus;
  profile: HealthProfile;
}

export function RecoveryAlertBanner({ status, profile }: Props) {
  const isSevereBp = status.latestBpCategory === "severe";
  const isHighBp = status.latestBpCategory === "high";
  const hasFever = Boolean(status.recentFever);
  const hasHeavyClots = Boolean(status.recentHeavyClots);
  const hasWarningSymptoms = status.recentWarningSymptoms.length > 0;

  if (!isSevereBp && !isHighBp && !hasFever && !hasHeavyClots && !hasWarningSymptoms) {
    return null;
  }

  const urgent = isSevereBp || (isHighBp && hasWarningSymptoms) || hasFever || hasHeavyClots;

  const alerts: string[] = [];
  if (isSevereBp && status.latestBp) {
    alerts.push(
      `Severe-range BP logged (${status.latestBp.systolic}/${status.latestBp.diastolic} mmHg at ${formatTimeShort(
        status.latestBp.startedAt
      )}). Rest seated for 15 min, recheck, and contact your OB-GYN or seek urgent care.`
    );
  } else if (isHighBp && status.latestBp) {
    alerts.push(
      `High-range BP logged (${status.latestBp.systolic}/${status.latestBp.diastolic} mmHg at ${formatTimeShort(
        status.latestBp.startedAt
      )}). Recheck after resting and notify your OB-GYN team if it stays ≥140/90.`
    );
  }

  if (hasFever && status.recentFever?.tempC != null) {
    alerts.push(
      `Postpartum fever logged (${formatTemp(
        status.recentFever.tempC,
        profile.tempUnit
      )} at ${formatTimeShort(
        status.recentFever.startedAt
      )}). Temperatures ≥100.4°F (38.0°C) warrant calling your OB-GYN.`
    );
  }

  if (hasHeavyClots && status.recentHeavyClots) {
    alerts.push(
      `Heavy bleeding with clots logged at ${formatTimeShort(
        status.recentHeavyClots.startedAt
      )}. Contact your OB-GYN if soaking a pad per hour or passing large clots.`
    );
  }

  if (hasWarningSymptoms) {
    const names = Array.from(
      new Set(status.recentWarningSymptoms.flatMap((s) => s.symptomTags ?? []))
    );
    alerts.push(
      `Warning symptom logged in last 24h: ${names.join(", ")}. Share with your OB-GYN, especially alongside elevated BP.`
    );
  }

  return (
    <div
      className={`rounded-2xl border p-3.5 text-xs ${
        urgent
          ? "border-rose-400 bg-rose-50 dark:border-rose-500/60 dark:bg-rose-950/45"
          : "border-orange-300 bg-orange-50 dark:border-orange-500/50 dark:bg-orange-950/35"
      }`}
    >
      <div className="flex items-start gap-2.5">
        {urgent ? (
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
        ) : (
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-orange-600 dark:text-orange-400" />
        )}
        <div className="min-w-0 flex-1 space-y-1.5">
          <div
            className={`font-semibold ${
              urgent
                ? "text-rose-900 dark:text-rose-200"
                : "text-orange-900 dark:text-orange-200"
            }`}
          >
            {urgent
              ? "Postpartum Check-In Alert — Contact Your OB-GYN"
              : "Elevated Reading / Symptom Watch"}
          </div>
          <ul
            className={`list-disc space-y-1 pl-4 ${
              urgent
                ? "text-rose-800 dark:text-rose-200/90"
                : "text-orange-800 dark:text-orange-200/90"
            }`}
          >
            {alerts.map((msg, i) => (
              <li key={i}>{msg}</li>
            ))}
          </ul>
          <div className="flex items-center justify-between gap-2 pt-1">
            <span className="text-[10px] opacity-75">
              Informational tracking aid only — always follow your care team&apos;s instructions.
            </span>
            <Link
              href="/report"
              className={`shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                urgent
                  ? "bg-rose-600 text-white dark:bg-rose-500 dark:text-slate-950"
                  : "bg-orange-500 text-white dark:bg-orange-400 dark:text-slate-950"
              }`}
            >
              OB-GYN Summary
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
