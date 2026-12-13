export type HealthEventType =
  | "bp"
  | "medication"
  | "water"
  | "walk"
  | "sleep"
  | "pain"
  | "temp"
  | "weight"
  | "bleeding"
  | "mood"
  | "symptom"
  | "note";

export type VolumeUnit = "oz" | "ml";
export type DistanceUnit = "mi" | "km";
export type TempUnit = "F" | "C";
export type WeightUnit = "lbs" | "kg";
export type ThemeMode = "dark" | "light";

export type BpArm = "left" | "right";
export type BpPosture = "sitting" | "lying";
export type BpCategory = "normal" | "elevated" | "high" | "severe";

export type WalkEffort = "easy" | "moderate" | "tired";
export type SleepQuality = "restful" | "broken" | "nap";
export type BleedingFlow = "spotting" | "light" | "moderate" | "heavy";

export interface MedicationScheduleItem {
  id: string;
  name: string;
  dose: string;
  times: string[]; // "HH:MM" 24-hour local strings, e.g. ["08:00", "20:00"]
  isBpMed: boolean;
  active: boolean;
}

export interface HealthProfile {
  id: string;
  name: string;
  deliveryDate: string; // YYYY-MM-DD
  volumeUnit: VolumeUnit;
  distanceUnit: DistanceUnit;
  tempUnit: TempUnit;
  weightUnit: WeightUnit;
  waterGoalMl: number;
  walkGoalMins: number;
  sleepGoalHours: number;
  bpCheckTimes: string[];
  medications: MedicationScheduleItem[];
  loggerName: string;
  partnerName?: string;
}

export interface HealthEvent {
  id: string;
  profileId: string;
  eventType: HealthEventType;
  startedAt: string;
  endedAt: string | null;
  // Blood pressure
  systolic?: number;
  diastolic?: number;
  pulse?: number;
  bpArm?: BpArm;
  bpPosture?: BpPosture;
  // Medication
  medScheduleId?: string;
  medSlotTime?: string;
  medName?: string;
  medDose?: string;
  isBpMed?: boolean;
  // Water
  amountMl?: number;
  // Walk
  distanceKm?: number;
  steps?: number;
  effort?: WalkEffort;
  // Sleep
  sleepQuality?: SleepQuality;
  // Pain (0-10)
  painScore?: number;
  painSite?: string;
  // Temperature (stored internally in Celsius)
  tempC?: number;
  // Weight (stored internally in kg)
  weightKg?: number;
  // Bleeding / Lochia
  bleedingFlow?: BleedingFlow;
  hasClots?: boolean;
  // Mood (1-5)
  moodScore?: number;
  moodTags?: string[];
  // Symptom / Note
  symptomTags?: string[];
  isWarningSign?: boolean;
  // Metadata
  loggedBy?: string;
  notes?: string;
  source: "app" | "import";
}

export interface DailyHealthTrendPoint {
  dayKey: string;
  label: string;
  bpCount: number;
  avgSystolic: number | null;
  avgDiastolic: number | null;
  maxSystolic: number | null;
  maxDiastolic: number | null;
  avgPulse: number | null;
  highBpCount: number;
  bpMedsTaken: number;
  bpMedsScheduled: number;
  otherMedsTaken: number;
  waterMl: number;
  walkMins: number;
  walkKm: number;
  daySleepHours: number;
  nightSleepHours: number;
  totalSleepHours: number;
  avgPain: number | null;
  maxTempC: number | null;
  avgWeightKg: number | null;
  avgMood: number | null;
  bleedingCount: number;
  heavyBleedingCount: number;
  warningSymptomCount: number;
}

export interface BpReadingPoint {
  id: string;
  timestampMs: number;
  label: string;
  fullTime: string;
  systolic: number;
  diastolic: number;
  pulse?: number;
  category: BpCategory;
}

export interface RhythmDayRow {
  dayKey: string;
  label: string;
  sleepBlocks: Array<{ startHour: number; endHour: number }>;
  walkBlocks: Array<{ startHour: number; endHour: number }>;
  bpMarkers: Array<{ hour: number; category: BpCategory }>;
  medHours: number[];
}
