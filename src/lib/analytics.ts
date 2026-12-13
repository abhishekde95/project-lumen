import { classifyBp, formatTimeShort } from "./healthStatus";
import type {
  BpReadingPoint,
  DailyHealthTrendPoint,
  HealthEvent,
  HealthProfile,
  RhythmDayRow,
} from "./types";

/** Formats a Date into local YYYY-MM-DD so charts group cleanly in the user's timezone. */
export function toLocalDayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function buildDayWindow(
  days: number,
  now: Date
): Array<{ dayKey: string; label: string; startMs: number; endMs: number }> {
  const count = Math.max(1, Math.min(90, Math.floor(days)));
  const result = [];
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  for (let i = count - 1; i >= 0; i--) {
    const dayStart = new Date(todayMidnight);
    dayStart.setDate(todayMidnight.getDate() - i);
    const dayEnd = new Date(dayStart);
    dayEnd.setDate(dayStart.getDate() + 1);

    result.push({
      dayKey: toLocalDayKey(dayStart),
      label: dayStart.toLocaleDateString([], { month: "short", day: "numeric" }),
      startMs: dayStart.getTime(),
      endMs: dayEnd.getTime(),
    });
  }
  return result;
}

/** Splits an overlapping sleep interval into daytime (07:00-19:00) and nighttime minutes. */
function allocateDayNightSleep(
  segStartMs: number,
  segEndMs: number,
  dayStartMs: number
): { dayMins: number; nightMins: number } {
  const morningCutoff = dayStartMs + 7 * 3600000;
  const eveningCutoff = dayStartMs + 19 * 3600000;

  const dayOverlapStart = Math.max(segStartMs, morningCutoff);
  const dayOverlapEnd = Math.min(segEndMs, eveningCutoff);
  const dayMins = Math.max(0, (dayOverlapEnd - dayOverlapStart) / 60000);
  const totalMins = Math.max(0, (segEndMs - segStartMs) / 60000);

  return {
    dayMins,
    nightMins: Math.max(0, totalMins - dayMins),
  };
}

export function getScheduledBpDoseCount(profile: HealthProfile): number {
  return profile.medications
    .filter((m) => m.active && m.isBpMed)
    .reduce((acc, m) => acc + Math.max(1, m.times.length), 0);
}

/** Aggregates all postpartum health metrics across the last `days` calendar days. */
export function computeDailyHealthTrends(
  events: HealthEvent[],
  profile: HealthProfile,
  days: number,
  now: Date = new Date()
): DailyHealthTrendPoint[] {
  const windowDays = buildDayWindow(days, now);
  const scheduledBpPerDay = getScheduledBpDoseCount(profile);

  interface Accumulator {
    dayKey: string;
    label: string;
    sysVals: number[];
    diaVals: number[];
    pulseVals: number[];
    highBpCount: number;
    bpMedsTaken: number;
    otherMedsTaken: number;
    waterMl: number;
    walkMins: number;
    walkKm: number;
    daySleepHours: number;
    nightSleepHours: number;
    painVals: number[];
    maxTempC: number | null;
    weightVals: number[];
    moodVals: number[];
    bleedingCount: number;
    heavyBleedingCount: number;
    warningSymptomCount: number;
  }

  const map = new Map<string, Accumulator>();
  for (const w of windowDays) {
    map.set(w.dayKey, {
      dayKey: w.dayKey,
      label: w.label,
      sysVals: [],
      diaVals: [],
      pulseVals: [],
      highBpCount: 0,
      bpMedsTaken: 0,
      otherMedsTaken: 0,
      waterMl: 0,
      walkMins: 0,
      walkKm: 0,
      daySleepHours: 0,
      nightSleepHours: 0,
      painVals: [],
      maxTempC: null,
      weightVals: [],
      moodVals: [],
      bleedingCount: 0,
      heavyBleedingCount: 0,
      warningSymptomCount: 0,
    });
  }

  for (const ev of events) {
    const startMs = new Date(ev.startedAt).getTime();
    if (Number.isNaN(startMs)) continue;

    if (ev.eventType === "sleep") {
      const endMs = ev.endedAt ? new Date(ev.endedAt).getTime() : now.getTime();
      if (endMs <= startMs) continue;

      for (const w of windowDays) {
        const overlapStart = Math.max(startMs, w.startMs);
        const overlapEnd = Math.min(endMs, w.endMs);
        if (overlapEnd <= overlapStart) continue;

        const acc = map.get(w.dayKey);
        if (!acc) continue;
        const { dayMins, nightMins } = allocateDayNightSleep(overlapStart, overlapEnd, w.startMs);
        acc.daySleepHours += dayMins / 60;
        acc.nightSleepHours += nightMins / 60;
      }
      continue;
    }

    if (ev.eventType === "walk") {
      const endMs = ev.endedAt ? new Date(ev.endedAt).getTime() : now.getTime();
      const dayKey = toLocalDayKey(new Date(startMs));
      const acc = map.get(dayKey);
      if (!acc) continue;
      if (endMs > startMs) {
        acc.walkMins += (endMs - startMs) / 60000;
      }
      if (ev.distanceKm && ev.distanceKm > 0) {
        acc.walkKm += ev.distanceKm;
      }
      continue;
    }

    const dayKey = toLocalDayKey(new Date(startMs));
    const acc = map.get(dayKey);
    if (!acc) continue;

    if (ev.eventType === "bp" && ev.systolic != null && ev.diastolic != null) {
      acc.sysVals.push(ev.systolic);
      acc.diaVals.push(ev.diastolic);
      if (ev.pulse != null && ev.pulse > 0) acc.pulseVals.push(ev.pulse);
      const cat = classifyBp(ev.systolic, ev.diastolic);
      if (cat === "high" || cat === "severe") acc.highBpCount += 1;
    } else if (ev.eventType === "medication") {
      if (ev.isBpMed) acc.bpMedsTaken += 1;
      else acc.otherMedsTaken += 1;
    } else if (ev.eventType === "water") {
      acc.waterMl += ev.amountMl ?? 0;
    } else if (ev.eventType === "pain" && ev.painScore != null) {
      acc.painVals.push(ev.painScore);
    } else if (ev.eventType === "temp" && ev.tempC != null) {
      acc.maxTempC = acc.maxTempC == null ? ev.tempC : Math.max(acc.maxTempC, ev.tempC);
    } else if (ev.eventType === "weight" && ev.weightKg != null) {
      acc.weightVals.push(ev.weightKg);
    } else if (ev.eventType === "mood" && ev.moodScore != null) {
      acc.moodVals.push(ev.moodScore);
    } else if (ev.eventType === "bleeding") {
      acc.bleedingCount += 1;
      if (ev.bleedingFlow === "heavy") acc.heavyBleedingCount += 1;
    } else if (ev.eventType === "symptom" && ev.isWarningSign) {
      acc.warningSymptomCount += 1;
    }
  }

  const avg = (nums: number[], digits = 0): number | null => {
    if (nums.length === 0) return null;
    const raw = nums.reduce((a, b) => a + b, 0) / nums.length;
    const factor = Math.pow(10, digits);
    return Math.round(raw * factor) / factor;
  };

  return Array.from(map.values()).map((a) => {
    const totalSleep = a.daySleepHours + a.nightSleepHours;
    return {
      dayKey: a.dayKey,
      label: a.label,
      bpCount: a.sysVals.length,
      avgSystolic: avg(a.sysVals, 0),
      avgDiastolic: avg(a.diaVals, 0),
      maxSystolic: a.sysVals.length > 0 ? Math.max(...a.sysVals) : null,
      maxDiastolic: a.diaVals.length > 0 ? Math.max(...a.diaVals) : null,
      avgPulse: avg(a.pulseVals, 0),
      highBpCount: a.highBpCount,
      bpMedsTaken: a.bpMedsTaken,
      bpMedsScheduled: scheduledBpPerDay,
      otherMedsTaken: a.otherMedsTaken,
      waterMl: Math.round(a.waterMl),
      walkMins: Math.round(a.walkMins),
      walkKm: Math.round(a.walkKm * 100) / 100,
      daySleepHours: Math.round(a.daySleepHours * 10) / 10,
      nightSleepHours: Math.round(a.nightSleepHours * 10) / 10,
      totalSleepHours: Math.round(totalSleep * 10) / 10,
      avgPain: avg(a.painVals, 1),
      maxTempC: a.maxTempC != null ? Math.round(a.maxTempC * 100) / 100 : null,
      avgWeightKg: avg(a.weightVals, 1),
      avgMood: avg(a.moodVals, 1),
      bleedingCount: a.bleedingCount,
      heavyBleedingCount: a.heavyBleedingCount,
      warningSymptomCount: a.warningSymptomCount,
    };
  });
}

/** Individual chronological BP reading points for the detailed Blood Pressure trend chart. */
export function computeBpReadingSeries(
  events: HealthEvent[],
  days: number,
  now: Date = new Date()
): BpReadingPoint[] {
  const windowDays = buildDayWindow(days, now);
  const startMs = windowDays[0]?.startMs ?? now.getTime() - days * 86400000;

  return events
    .filter(
      (ev) =>
        ev.eventType === "bp" &&
        ev.systolic != null &&
        ev.diastolic != null &&
        new Date(ev.startedAt).getTime() >= startMs
    )
    .sort((a, b) => new Date(a.startedAt).getTime() - new Date(b.startedAt).getTime())
    .map((ev) => {
      const d = new Date(ev.startedAt);
      return {
        id: ev.id,
        timestampMs: d.getTime(),
        label: d.toLocaleDateString([], { month: "short", day: "numeric" }),
        fullTime: `${d.toLocaleDateString([], { month: "short", day: "numeric" })} · ${formatTimeShort(
          ev.startedAt
        )}`,
        systolic: ev.systolic!,
        diastolic: ev.diastolic!,
        pulse: ev.pulse,
        category: classifyBp(ev.systolic!, ev.diastolic!),
      };
    });
}

/** Builds a 24-hour rhythm strip showing sleep blocks, walk blocks, BP checks, and meds. */
export function build24HourRecoveryRhythm(
  events: HealthEvent[],
  days: number,
  now: Date = new Date()
): RhythmDayRow[] {
  const windowDays = buildDayWindow(days, now);
  const rows = new Map<string, RhythmDayRow>();

  for (const w of windowDays) {
    rows.set(w.dayKey, {
      dayKey: w.dayKey,
      label: w.label,
      sleepBlocks: [],
      walkBlocks: [],
      bpMarkers: [],
      medHours: [],
    });
  }

  for (const ev of events) {
    const startMs = new Date(ev.startedAt).getTime();
    if (Number.isNaN(startMs)) continue;

    if (ev.eventType === "sleep" || ev.eventType === "walk") {
      const endMs = ev.endedAt ? new Date(ev.endedAt).getTime() : now.getTime();
      for (const w of windowDays) {
        const overlapStart = Math.max(startMs, w.startMs);
        const overlapEnd = Math.min(endMs, w.endMs);
        if (overlapEnd <= overlapStart) continue;
        const block = {
          startHour: (overlapStart - w.startMs) / 3600000,
          endHour: (overlapEnd - w.startMs) / 3600000,
        };
        if (ev.eventType === "sleep") rows.get(w.dayKey)?.sleepBlocks.push(block);
        else rows.get(w.dayKey)?.walkBlocks.push(block);
      }
      continue;
    }

    const startDate = new Date(startMs);
    const row = rows.get(toLocalDayKey(startDate));
    if (!row) continue;
    const hour = startDate.getHours() + startDate.getMinutes() / 60;

    if (ev.eventType === "bp" && ev.systolic != null && ev.diastolic != null) {
      row.bpMarkers.push({
        hour,
        category: classifyBp(ev.systolic, ev.diastolic),
      });
    } else if (ev.eventType === "medication" && ev.isBpMed) {
      row.medHours.push(hour);
    }
  }

  return Array.from(rows.values());
}

export function getTodayHealthSummary(
  events: HealthEvent[],
  profile: HealthProfile,
  now: Date = new Date()
): DailyHealthTrendPoint {
  return computeDailyHealthTrends(events, profile, 1, now)[0];
}
