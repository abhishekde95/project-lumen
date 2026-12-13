import type {
  BleedingFlow,
  BpCategory,
  DistanceUnit,
  HealthEvent,
  HealthProfile,
  MedicationScheduleItem,
  TempUnit,
  VolumeUnit,
  WeightUnit,
} from "./types";

const ML_PER_OZ = 29.5735;
const KM_PER_MI = 1.60934;
const LB_PER_KG = 2.20462;

export const PREECLAMPSIA_WARNING_SYMPTOMS = [
  "Headache",
  "Vision changes",
  "Swelling (face/hands)",
  "Shortness of breath",
  "Upper belly pain",
] as const;

export const RECOVERY_CHECKIN_CHIPS = [
  "Feeling good",
  "Incision healing ok",
  "Fatigue",
  "Dizziness",
  "Breast engorgement",
  "OB follow-up",
] as const;

export const PAIN_SITES = [
  "Incision",
  "Cramping",
  "Perineal",
  "Headache",
  "Back / Shoulders",
  "Breast",
] as const;

export const MOOD_LABELS: Record<number, { label: string; short: string }> = {
  1: { label: "Struggling", short: "Rough" },
  2: { label: "Low", short: "Low" },
  3: { label: "Okay", short: "Okay" },
  4: { label: "Good", short: "Good" },
  5: { label: "Great", short: "Great" },
};

export const MOOD_TAGS = [
  "Calm",
  "Anxious",
  "Tearful",
  "Overwhelmed",
  "Supported",
  "Rested",
] as const;

// --- Unit conversions & formatting ---

export function mlToOz(ml: number): number {
  return Math.round((ml / ML_PER_OZ) * 10) / 10;
}

export function ozToMl(oz: number): number {
  return Math.round(oz * ML_PER_OZ);
}

export function formatVolume(ml: number | undefined, unit: VolumeUnit): string {
  if (!ml || ml <= 0) return `0 ${unit}`;
  return unit === "oz" ? `${mlToOz(ml)} oz` : `${Math.round(ml)} ml`;
}

export function kmToMi(km: number): number {
  return Math.round((km / KM_PER_MI) * 100) / 100;
}

export function miToKm(mi: number): number {
  return Math.round(mi * KM_PER_MI * 100) / 100;
}

export function formatDistance(km: number | undefined, unit: DistanceUnit): string {
  if (!km || km <= 0) return "";
  return unit === "mi" ? `${kmToMi(km)} mi` : `${Math.round(km * 100) / 100} km`;
}

export function cToF(c: number): number {
  return Math.round(((c * 9) / 5 + 32) * 10) / 10;
}

export function fToC(f: number): number {
  return Math.round((((f - 32) * 5) / 9) * 100) / 100;
}

export function formatTemp(tempC: number | undefined, unit: TempUnit): string {
  if (tempC == null || Number.isNaN(tempC)) return "";
  return unit === "F" ? `${cToF(tempC).toFixed(1)}°F` : `${tempC.toFixed(1)}°C`;
}

export function isFeverTemp(tempC: number | undefined): boolean {
  // Clinical postpartum fever threshold: >= 100.4°F (38.0°C)
  return tempC != null && tempC >= 38.0;
}

export function kgToLbs(kg: number): number {
  return Math.round(kg * LB_PER_KG * 10) / 10;
}

export function lbsToKg(lbs: number): number {
  return Math.round((lbs / LB_PER_KG) * 100) / 100;
}

export function formatWeight(weightKg: number | undefined, unit: WeightUnit): string {
  if (weightKg == null || Number.isNaN(weightKg)) return "";
  return unit === "lbs" ? `${kgToLbs(weightKg).toFixed(1)} lbs` : `${weightKg.toFixed(1)} kg`;
}

export function formatDuration(mins: number): string {
  const safe = Math.max(0, Math.round(mins));
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export function formatTimeShort(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

export function formatSlotTime(hhmm: string): string {
  const [hStr, mStr] = hhmm.split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

export function toLocalDatetimeInput(value: string | number): string {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

export function diffMinutes(startIso: string, endMs: number): number {
  return Math.max(0, Math.round((endMs - new Date(startIso).getTime()) / 60000));
}

export function getPostpartumDay(deliveryDate: string, nowMs: number = Date.now()): number | null {
  if (!deliveryDate) return null;
  const [y, m, d] = deliveryDate.split("-").map(Number);
  if (!y || !m || !d) return null;
  const start = new Date(y, m - 1, d);
  const now = new Date(nowMs);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.floor((today.getTime() - start.getTime()) / 86400000);
  return diffDays >= 0 ? diffDays : null;
}

// --- Clinical BP classification (informational ACOG postpartum thresholds) ---

export function classifyBp(systolic: number, diastolic: number): BpCategory {
  if (systolic >= 160 || diastolic >= 110) return "severe";
  if (systolic >= 140 || diastolic >= 90) return "high";
  if (systolic >= 120 || diastolic >= 80) return "elevated";
  return "normal";
}

export function bpCategoryMeta(category: BpCategory): {
  label: string;
  shortLabel: string;
  badgeClass: string;
  dotColor: string;
} {
  switch (category) {
    case "severe":
      return {
        label: "Severe (≥160/110)",
        shortLabel: "Severe",
        badgeClass:
          "bg-rose-600 text-white dark:bg-rose-500 dark:text-slate-950 font-semibold",
        dotColor: "#f43f5e",
      };
    case "high":
      return {
        label: "High (≥140/90)",
        shortLabel: "High",
        badgeClass:
          "bg-orange-100 text-orange-900 ring-1 ring-orange-400/70 dark:bg-orange-500/20 dark:text-orange-200 dark:ring-orange-400/50",
        dotColor: "#f97316",
      };
    case "elevated":
      return {
        label: "Elevated",
        shortLabel: "Elevated",
        badgeClass:
          "bg-amber-100 text-amber-900 ring-1 ring-amber-400/60 dark:bg-amber-500/20 dark:text-amber-200 dark:ring-amber-400/40",
        dotColor: "#f59e0b",
      };
    case "normal":
    default:
      return {
        label: "Normal",
        shortLabel: "Normal",
        badgeClass:
          "bg-emerald-100 text-emerald-900 ring-1 ring-emerald-400/60 dark:bg-emerald-500/20 dark:text-emerald-200 dark:ring-emerald-400/40",
        dotColor: "#10b981",
      };
  }
}

export function bleedingFlowLabel(flow?: BleedingFlow): string {
  switch (flow) {
    case "spotting":
      return "Spotting";
    case "light":
      return "Light";
    case "moderate":
      return "Moderate";
    case "heavy":
      return "Heavy";
    default:
      return "Bleeding";
  }
}

// --- Scheduled medication slot matching ---

export interface ScheduledDoseSlot {
  key: string;
  med: MedicationScheduleItem;
  slotTime: string; // "08:00"
  takenEvent: HealthEvent | null;
  isDueNow: boolean;
}

export function buildTodayMedicationSlots(
  medications: MedicationScheduleItem[],
  todayMedEvents: HealthEvent[],
  nowMs: number = Date.now()
): ScheduledDoseSlot[] {
  const now = new Date(nowMs);
  const nowMins = now.getHours() * 60 + now.getMinutes();
  const usedEventIds = new Set<string>();
  const slots: ScheduledDoseSlot[] = [];

  const activeMeds = medications.filter((m) => m.active);
  for (const med of activeMeds) {
    const times = med.times.length > 0 ? med.times : ["08:00"];
    for (const slotTime of times) {
      // Exact slot match first, then fallback to matching medScheduleId or medName
      let matched =
        todayMedEvents.find(
          (ev) =>
            !usedEventIds.has(ev.id) &&
            ev.medScheduleId === med.id &&
            ev.medSlotTime === slotTime
        ) ?? null;

      if (!matched) {
        matched =
          todayMedEvents.find(
            (ev) =>
              !usedEventIds.has(ev.id) &&
              (ev.medScheduleId === med.id ||
                ev.medName?.toLowerCase() === med.name.toLowerCase())
          ) ?? null;
      }

      if (matched) usedEventIds.add(matched.id);

      const [hStr, mStr] = slotTime.split(":");
      const slotMins = (Number(hStr) || 0) * 60 + (Number(mStr) || 0);
      const isDueNow = !matched && nowMins >= slotMins - 30;

      slots.push({
        key: `${med.id}__${slotTime}`,
        med,
        slotTime,
        takenEvent: matched,
        isDueNow,
      });
    }
  }

  return slots.sort((a, b) => a.slotTime.localeCompare(b.slotTime));
}

// --- Real-time Dashboard Status ---

export interface DashboardStatus {
  activeWalk: HealthEvent | null;
  activeSleep: HealthEvent | null;
  latestBp: HealthEvent | null;
  latestBpCategory: BpCategory | null;
  minsSinceLastBp: number | null;
  nextBpCheckLabel: string;
  bpMedSlots: ScheduledDoseSlot[];
  otherMedSlots: ScheduledDoseSlot[];
  bpMedsTakenToday: number;
  bpMedsScheduledToday: number;
  nextDueBpMed: ScheduledDoseSlot | null;
  latestTemp: HealthEvent | null;
  latestPain: HealthEvent | null;
  latestWeight: HealthEvent | null;
  latestMood: HealthEvent | null;
  latestBleeding: HealthEvent | null;
  recentWarningSymptoms: HealthEvent[];
  recentFever: HealthEvent | null;
  recentHeavyClots: HealthEvent | null;
}

export function toLocalDayKeySimple(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function computeDashboardStatus(
  events: HealthEvent[],
  profile: HealthProfile,
  nowMs: number = Date.now()
): DashboardStatus {
  const sorted = [...events].sort(
    (a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime()
  );

  const todayKey = toLocalDayKeySimple(new Date(nowMs));
  const cutoff24h = nowMs - 24 * 3600000;

  const activeWalk =
    sorted.find((e) => e.eventType === "walk" && e.endedAt === null) ?? null;
  const activeSleep =
    sorted.find((e) => e.eventType === "sleep" && e.endedAt === null) ?? null;

  const latestBp =
    sorted.find(
      (e) => e.eventType === "bp" && e.systolic != null && e.diastolic != null
    ) ?? null;
  const latestBpCategory =
    latestBp && latestBp.systolic != null && latestBp.diastolic != null
      ? classifyBp(latestBp.systolic, latestBp.diastolic)
      : null;
  const minsSinceLastBp = latestBp ? diffMinutes(latestBp.startedAt, nowMs) : null;

  // Determine next BP check slot for today
  const now = new Date(nowMs);
  const nowHhMm = `${String(now.getHours()).padStart(2, "0")}:${String(
    now.getMinutes()
  ).padStart(2, "0")}`;
  const checkTimes = [...(profile.bpCheckTimes ?? ["08:00", "20:00"])].sort();
  const upcomingCheck = checkTimes.find((t) => t > nowHhMm);
  const nextBpCheckLabel = upcomingCheck
    ? `Next check ~${formatSlotTime(upcomingCheck)}`
    : checkTimes.length > 0
    ? `Tomorrow ${formatSlotTime(checkTimes[0])}`
    : "Check as advised";

  const todayMedEvents = sorted.filter(
    (e) =>
      e.eventType === "medication" &&
      toLocalDayKeySimple(new Date(e.startedAt)) === todayKey
  );

  const allSlots = buildTodayMedicationSlots(profile.medications, todayMedEvents, nowMs);
  const bpMedSlots = allSlots.filter((s) => s.med.isBpMed);
  const otherMedSlots = allSlots.filter((s) => !s.med.isBpMed);

  const bpMedsTakenToday = bpMedSlots.filter((s) => Boolean(s.takenEvent)).length;
  const bpMedsScheduledToday = bpMedSlots.length;
  const nextDueBpMed = bpMedSlots.find((s) => !s.takenEvent) ?? null;

  const latestTemp = sorted.find((e) => e.eventType === "temp" && e.tempC != null) ?? null;
  const latestPain = sorted.find((e) => e.eventType === "pain" && e.painScore != null) ?? null;
  const latestWeight = sorted.find((e) => e.eventType === "weight" && e.weightKg != null) ?? null;
  const latestMood = sorted.find((e) => e.eventType === "mood" && e.moodScore != null) ?? null;
  const latestBleeding = sorted.find((e) => e.eventType === "bleeding") ?? null;

  const recentWarningSymptoms = sorted.filter(
    (e) =>
      e.eventType === "symptom" &&
      e.isWarningSign &&
      new Date(e.startedAt).getTime() >= cutoff24h
  );

  const recentFever =
    sorted.find(
      (e) =>
        e.eventType === "temp" &&
        isFeverTemp(e.tempC) &&
        new Date(e.startedAt).getTime() >= cutoff24h
    ) ?? null;

  const recentHeavyClots =
    sorted.find(
      (e) =>
        e.eventType === "bleeding" &&
        e.bleedingFlow === "heavy" &&
        Boolean(e.hasClots) &&
        new Date(e.startedAt).getTime() >= cutoff24h
    ) ?? null;

  return {
    activeWalk,
    activeSleep,
    latestBp,
    latestBpCategory,
    minsSinceLastBp,
    nextBpCheckLabel,
    bpMedSlots,
    otherMedSlots,
    bpMedsTakenToday,
    bpMedsScheduledToday,
    nextDueBpMed,
    latestTemp,
    latestPain,
    latestWeight,
    latestMood,
    latestBleeding,
    recentWarningSymptoms,
    recentFever,
    recentHeavyClots,
  };
}
