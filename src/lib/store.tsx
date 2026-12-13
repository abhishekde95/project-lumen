"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { getSupabaseClient } from "./supabase";
import type {
  BleedingFlow,
  BpArm,
  BpPosture,
  DistanceUnit,
  HealthEvent,
  HealthProfile,
  MedicationScheduleItem,
  SleepQuality,
  TempUnit,
  ThemeMode,
  VolumeUnit,
  WalkEffort,
  WeightUnit,
} from "./types";

const PROFILE_KEY = "lumen_health_profile_v1";
const EVENTS_KEY = "lumen_health_events_v1";
const TOMBSTONES_KEY = "lumen_deleted_events_v1";
const SYNCED_IDS_KEY = "lumen_synced_ids_v1";
const THEME_KEY = "lumen_theme_v1";

export const DEFAULT_MEDICATIONS: MedicationScheduleItem[] = [
  {
    id: "med-labetalol",
    name: "Labetalol",
    dose: "200 mg",
    times: ["08:00", "20:00"],
    isBpMed: true,
    active: true,
  },
  {
    id: "med-nifedipine",
    name: "Nifedipine XL",
    dose: "30 mg",
    times: ["08:00"],
    isBpMed: true,
    active: true,
  },
  {
    id: "med-ibuprofen",
    name: "Ibuprofen",
    dose: "600 mg",
    times: ["08:00", "14:00", "20:00"],
    isBpMed: false,
    active: true,
  },
  {
    id: "med-prenatal",
    name: "Prenatal + Iron",
    dose: "1 tab",
    times: ["09:00"],
    isBpMed: false,
    active: true,
  },
];

function defaultDeliveryDate(): string {
  const d = new Date();
  d.setDate(d.getDate() - 10);
  return d.toISOString().slice(0, 10);
}

const DEFAULT_PROFILE: HealthProfile = {
  id: "",
  name: "Postpartum Recovery",
  deliveryDate: defaultDeliveryDate(),
  volumeUnit: "oz",
  distanceUnit: "mi",
  tempUnit: "F",
  weightUnit: "lbs",
  waterGoalMl: 2957, // ~100 oz
  walkGoalMins: 20,
  sleepGoalHours: 7,
  bpCheckTimes: ["08:00", "20:00"],
  medications: DEFAULT_MEDICATIONS,
  loggerName: "Mom",
  partnerName: "Partner",
};

interface LumenContextValue {
  ready: boolean;
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  profile: HealthProfile;
  events: HealthEvent[];
  supabaseConfigured: boolean;
  supabaseUserEmail: string | null;
  supabaseActive: boolean;
  membershipStatus: "unknown" | "authorized" | "unlinked";
  syncStatus: string | null;
  signInSupabase: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  sendMagicLinkSupabase: (email: string) => Promise<{ ok: boolean; error?: string }>;
  signOutSupabase: () => Promise<void>;
  updateProfile: (patch: Partial<HealthProfile>) => void;
  switchProfileId: (newProfileId: string, moveLocalEvents: boolean) => boolean;
  syncNow: () => Promise<void>;
  // Quick logging actions
  logBp: (input: {
    systolic: number;
    diastolic: number;
    pulse?: number;
    bpArm?: BpArm;
    bpPosture?: BpPosture;
    notes?: string;
    atIso?: string;
  }) => void;
  logMedication: (input: {
    medScheduleId?: string;
    medSlotTime?: string;
    medName: string;
    medDose?: string;
    isBpMed: boolean;
    notes?: string;
    atIso?: string;
  }) => void;
  logWater: (amountMl: number, atIso?: string, notes?: string) => void;
  logQuickWalk: (input: {
    durationMins: number;
    distanceKm?: number;
    steps?: number;
    effort?: WalkEffort;
    notes?: string;
    endIso?: string;
  }) => void;
  startTimer: (type: "walk" | "sleep", sleepQuality?: SleepQuality) => void;
  stopTimer: (eventId: string, patch?: Partial<HealthEvent>) => void;
  logPain: (painScore: number, painSite?: string, notes?: string, atIso?: string) => void;
  logTemp: (tempC: number, notes?: string, atIso?: string) => void;
  logWeight: (weightKg: number, notes?: string, atIso?: string) => void;
  logBleeding: (flow: BleedingFlow, hasClots?: boolean, notes?: string, atIso?: string) => void;
  logMood: (moodScore: number, moodTags?: string[], notes?: string, atIso?: string) => void;
  logSymptom: (tags: string[], isWarningSign: boolean, notes?: string, atIso?: string) => void;
  logNote: (text: string, atIso?: string) => void;
  addPastEvent: (event: Omit<HealthEvent, "id" | "profileId">) => void;
  updateEvent: (id: string, patch: Partial<HealthEvent>) => void;
  deleteEvent: (id: string) => void;
  loadDemoData: () => void;
  clearAllEvents: () => void;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function sortEventsDesc(list: HealthEvent[]): HealthEvent[] {
  return [...list].sort(
    (a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime()
  );
}

function mergeEvents(primary: HealthEvent[], secondary: HealthEvent[]): HealthEvent[] {
  const seenIds = new Set<string>();
  const out: HealthEvent[] = [];
  for (const ev of [...primary, ...secondary]) {
    if (seenIds.has(ev.id)) continue;
    seenIds.add(ev.id);
    out.push(ev);
  }
  return sortEventsDesc(out);
}

function toProfileRow(profile: HealthProfile) {
  return {
    id: profile.id,
    name: profile.name,
    delivery_date: profile.deliveryDate,
    volume_unit: profile.volumeUnit,
    distance_unit: profile.distanceUnit,
    temp_unit: profile.tempUnit,
    weight_unit: profile.weightUnit,
    water_goal_ml: profile.waterGoalMl,
    walk_goal_mins: profile.walkGoalMins,
    sleep_goal_hours: profile.sleepGoalHours,
    bp_check_times: profile.bpCheckTimes,
    medications: profile.medications,
  };
}

function toEventRow(ev: HealthEvent) {
  return {
    id: ev.id,
    profile_id: ev.profileId,
    event_type: ev.eventType,
    started_at: ev.startedAt,
    ended_at: ev.endedAt,
    systolic: ev.systolic ?? null,
    diastolic: ev.diastolic ?? null,
    pulse: ev.pulse ?? null,
    bp_arm: ev.bpArm ?? null,
    bp_posture: ev.bpPosture ?? null,
    med_schedule_id: ev.medScheduleId ?? null,
    med_slot_time: ev.medSlotTime ?? null,
    med_name: ev.medName ?? null,
    med_dose: ev.medDose ?? null,
    is_bp_med: ev.isBpMed ?? null,
    amount_ml: ev.amountMl ?? null,
    distance_km: ev.distanceKm ?? null,
    steps: ev.steps ?? null,
    effort: ev.effort ?? null,
    sleep_quality: ev.sleepQuality ?? null,
    pain_score: ev.painScore ?? null,
    pain_site: ev.painSite ?? null,
    temp_c: ev.tempC ?? null,
    weight_kg: ev.weightKg ?? null,
    bleeding_flow: ev.bleedingFlow ?? null,
    has_clots: ev.hasClots ?? null,
    mood_score: ev.moodScore ?? null,
    mood_tags: ev.moodTags ?? null,
    symptom_tags: ev.symptomTags ?? null,
    is_warning_sign: ev.isWarningSign ?? null,
    logged_by_name: ev.loggedBy ?? null,
    notes: ev.notes ?? null,
    source: ev.source,
  };
}

function fromEventRow(row: Record<string, unknown>): HealthEvent {
  return {
    id: String(row.id),
    profileId: String(row.profile_id),
    eventType: row.event_type as HealthEvent["eventType"],
    startedAt: String(row.started_at),
    endedAt: row.ended_at ? String(row.ended_at) : null,
    systolic: row.systolic != null ? Number(row.systolic) : undefined,
    diastolic: row.diastolic != null ? Number(row.diastolic) : undefined,
    pulse: row.pulse != null ? Number(row.pulse) : undefined,
    bpArm: (row.bp_arm as BpArm | null) ?? undefined,
    bpPosture: (row.bp_posture as BpPosture | null) ?? undefined,
    medScheduleId: (row.med_schedule_id as string | null) ?? undefined,
    medSlotTime: (row.med_slot_time as string | null) ?? undefined,
    medName: (row.med_name as string | null) ?? undefined,
    medDose: (row.med_dose as string | null) ?? undefined,
    isBpMed: row.is_bp_med != null ? Boolean(row.is_bp_med) : undefined,
    amountMl: row.amount_ml != null ? Number(row.amount_ml) : undefined,
    distanceKm: row.distance_km != null ? Number(row.distance_km) : undefined,
    steps: row.steps != null ? Number(row.steps) : undefined,
    effort: (row.effort as WalkEffort | null) ?? undefined,
    sleepQuality: (row.sleep_quality as SleepQuality | null) ?? undefined,
    painScore: row.pain_score != null ? Number(row.pain_score) : undefined,
    painSite: (row.pain_site as string | null) ?? undefined,
    tempC: row.temp_c != null ? Number(row.temp_c) : undefined,
    weightKg: row.weight_kg != null ? Number(row.weight_kg) : undefined,
    bleedingFlow: (row.bleeding_flow as BleedingFlow | null) ?? undefined,
    hasClots: row.has_clots != null ? Boolean(row.has_clots) : undefined,
    moodScore: row.mood_score != null ? Number(row.mood_score) : undefined,
    moodTags: Array.isArray(row.mood_tags) ? (row.mood_tags as string[]) : undefined,
    symptomTags: Array.isArray(row.symptom_tags) ? (row.symptom_tags as string[]) : undefined,
    isWarningSign: row.is_warning_sign != null ? Boolean(row.is_warning_sign) : undefined,
    loggedBy: (row.logged_by_name as string | null) ?? undefined,
    notes: (row.notes as string | null) ?? undefined,
    source: (row.source as HealthEvent["source"]) ?? "app",
  };
}

/** Generates realistic 10-day postpartum recovery history so charts & OB-GYN report work immediately. */
function generateDemoEvents(profileId: string): HealthEvent[] {
  const now = new Date();
  const demo: HealthEvent[] = [];

  for (let dayOffset = 9; dayOffset >= 0; dayOffset--) {
    const base = new Date(now.getFullYear(), now.getMonth(), now.getDate() - dayOffset);
    const makeTime = (hour: number, min: number) => {
      const d = new Date(base);
      d.setHours(hour, min, 0, 0);
      return d;
    };

    // Gradual BP recovery trend (slightly higher early postpartum, stabilizing under 130/84)
    const bpSlots: Array<[number, number, number, number, number]> = [
      [
        8,
        15,
        Math.round(124 + dayOffset * 1.9 + (dayOffset === 6 ? 6 : 0)),
        Math.round(79 + dayOffset * 1.1 + (dayOffset === 6 ? 4 : 0)),
        74 + (dayOffset % 4),
      ],
      [
        20,
        10,
        Math.round(122 + dayOffset * 1.6),
        Math.round(77 + dayOffset * 1.0),
        71 + (dayOffset % 5),
      ],
    ];

    for (const [h, m, sys, dia, pulse] of bpSlots) {
      const at = makeTime(h, m);
      if (at.getTime() > now.getTime()) continue;
      demo.push({
        id: crypto.randomUUID(),
        profileId,
        eventType: "bp",
        startedAt: at.toISOString(),
        endedAt: at.toISOString(),
        systolic: sys,
        diastolic: dia,
        pulse,
        bpArm: "left",
        bpPosture: "sitting",
        notes: h < 12 ? "Seated 5 min before breakfast" : "Evening check before bedtime med",
        loggedBy: "Mom",
        source: "app",
      });
    }

    // Scheduled BP Meds (Labetalol 200 mg BID, Nifedipine XL 30 mg AM) + Ibuprofen + Prenatal
    const medSlots: Array<[number, number, string, string, string, string, boolean]> = [
      [8, 5, "med-labetalol", "08:00", "Labetalol", "200 mg", true],
      [8, 6, "med-nifedipine", "08:00", "Nifedipine XL", "30 mg", true],
      [8, 10, "med-ibuprofen", "08:00", "Ibuprofen", "600 mg", false],
      [9, 0, "med-prenatal", "09:00", "Prenatal + Iron", "1 tab", false],
      [14, 15, "med-ibuprofen", "14:00", "Ibuprofen", "600 mg", false],
      [20, 15, "med-labetalol", "20:00", "Labetalol", "200 mg", true],
      [20, 20, "med-ibuprofen", "20:00", "Ibuprofen", "600 mg", false],
    ];
    for (const [h, m, schedId, slot, name, dose, isBp] of medSlots) {
      // Simulate one missed evening BP dose 5 days ago for realistic adherence graph
      if (dayOffset === 5 && schedId === "med-labetalol" && slot === "20:00") continue;
      // Ibuprofen tapering off in the most recent days
      if (schedId === "med-ibuprofen" && dayOffset < 2 && slot === "14:00") continue;
      const at = makeTime(h, m);
      if (at.getTime() > now.getTime()) continue;
      demo.push({
        id: crypto.randomUUID(),
        profileId,
        eventType: "medication",
        startedAt: at.toISOString(),
        endedAt: at.toISOString(),
        medScheduleId: schedId,
        medSlotTime: slot,
        medName: name,
        medDose: dose,
        isBpMed: isBp,
        loggedBy: "Mom",
        source: "app",
      });
    }

    // Water intake (~80–112 oz/day in 16 oz / 473 ml pours)
    const waterHours = [7, 10, 12, 15, 18, 21];
    waterHours.forEach((h, idx) => {
      if (dayOffset % 3 === 1 && idx === 5) return;
      const at = makeTime(h, 20);
      if (at.getTime() > now.getTime()) return;
      demo.push({
        id: crypto.randomUUID(),
        profileId,
        eventType: "water",
        startedAt: at.toISOString(),
        endedAt: at.toISOString(),
        amountMl: idx % 2 === 0 ? 473 : 355, // 16 oz or 12 oz
        loggedBy: "Mom",
        source: "app",
      });
    });

    // Gentle postpartum walk (building from 12 min to 28 min)
    const walkStart = makeTime(16, 30);
    if (walkStart.getTime() <= now.getTime()) {
      const mins = 12 + (9 - dayOffset) * 2;
      const end = new Date(walkStart.getTime() + mins * 60000);
      const clampedEnd = end.getTime() > now.getTime() ? now : end;
      demo.push({
        id: crypto.randomUUID(),
        profileId,
        eventType: "walk",
        startedAt: walkStart.toISOString(),
        endedAt: clampedEnd.toISOString(),
        distanceKm: Math.round((mins * 0.065) * 100) / 100,
        effort: dayOffset > 6 ? "tired" : "easy",
        notes: dayOffset % 2 === 0 ? "Neighborhood stroller walk" : "Gentle loop outside",
        loggedBy: "Mom",
        source: "app",
      });
    }

    // Fragmented postpartum sleep (overnight segments + afternoon nap)
    const sleepSlots: Array<[number, number, number, SleepQuality]> = [
      [0, 15, 165, "broken"],
      [3, 30, 150, "restful"],
      [13, 30, 65, "nap"],
      [21, 45, 125, "restful"],
    ];
    for (const [h, m, dur, quality] of sleepSlots) {
      const start = makeTime(h, m);
      if (start.getTime() > now.getTime()) continue;
      const end = new Date(start.getTime() + dur * 60000);
      const clampedEnd = end.getTime() > now.getTime() ? now : end;
      demo.push({
        id: crypto.randomUUID(),
        profileId,
        eventType: "sleep",
        startedAt: start.toISOString(),
        endedAt: clampedEnd.toISOString(),
        sleepQuality: quality,
        loggedBy: "Mom",
        source: "app",
      });
    }

    // Daily vitals: Pain trending down (5 -> 1), Temp normal (~98.2-98.6 F), Weight, Lochia, Mood
    const morningCheck = makeTime(9, 15);
    if (morningCheck.getTime() <= now.getTime()) {
      demo.push({
        id: crypto.randomUUID(),
        profileId,
        eventType: "pain",
        startedAt: morningCheck.toISOString(),
        endedAt: morningCheck.toISOString(),
        painScore: Math.max(1, Math.min(5, Math.round(1 + dayOffset * 0.45))),
        painSite: dayOffset > 4 ? "Incision" : "Cramping",
        loggedBy: "Mom",
        source: "app",
      });

      demo.push({
        id: crypto.randomUUID(),
        profileId,
        eventType: "temp",
        startedAt: makeTime(9, 20).toISOString(),
        endedAt: makeTime(9, 20).toISOString(),
        tempC: Math.round((36.7 + (dayOffset % 3) * 0.15) * 100) / 100,
        loggedBy: "Mom",
        source: "app",
      });

      if (dayOffset % 2 === 0) {
        demo.push({
          id: crypto.randomUUID(),
          profileId,
          eventType: "weight",
          startedAt: makeTime(8, 30).toISOString(),
          endedAt: makeTime(8, 30).toISOString(),
          weightKg: Math.round((71.8 + dayOffset * 0.25) * 10) / 10,
          loggedBy: "Mom",
          source: "app",
        });
      }

      const flow: BleedingFlow =
        dayOffset >= 7 ? "moderate" : dayOffset >= 3 ? "light" : "spotting";
      demo.push({
        id: crypto.randomUUID(),
        profileId,
        eventType: "bleeding",
        startedAt: makeTime(11, 0).toISOString(),
        endedAt: makeTime(11, 0).toISOString(),
        bleedingFlow: flow,
        hasClots: false,
        loggedBy: "Mom",
        source: "app",
      });

      demo.push({
        id: crypto.randomUUID(),
        profileId,
        eventType: "mood",
        startedAt: makeTime(19, 30).toISOString(),
        endedAt: makeTime(19, 30).toISOString(),
        moodScore: dayOffset >= 7 ? 3 : dayOffset === 5 ? 3 : 4,
        moodTags: dayOffset >= 7 ? ["Tearful", "Supported"] : ["Calm", "Supported"],
        loggedBy: "Mom",
        source: "app",
      });
    }

    if (dayOffset === 6) {
      const symTime = makeTime(14, 15);
      if (symTime.getTime() <= now.getTime()) {
        demo.push({
          id: crypto.randomUUID(),
          profileId,
          eventType: "symptom",
          startedAt: symTime.toISOString(),
          endedAt: symTime.toISOString(),
          symptomTags: ["Headache"],
          isWarningSign: true,
          notes: "Mild frontal headache, resolved after water and rest",
          loggedBy: "Mom",
          source: "app",
        });
      }
    }

    if (dayOffset === 2) {
      const noteTime = makeTime(11, 30);
      if (noteTime.getTime() <= now.getTime()) {
        demo.push({
          id: crypto.randomUUID(),
          profileId,
          eventType: "note",
          startedAt: noteTime.toISOString(),
          endedAt: noteTime.toISOString(),
          notes: "OB telehealth check-in — keep Labetalol 200 mg BID until 2-week follow-up",
          loggedBy: "Mom",
          source: "app",
        });
      }
    }
  }

  return sortEventsDesc(demo);
}

const LumenContext = createContext<LumenContextValue | null>(null);

export function LumenProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [theme, setThemeState] = useState<ThemeMode>("dark");
  const [profile, setProfile] = useState<HealthProfile>(DEFAULT_PROFILE);
  const [events, setEvents] = useState<HealthEvent[]>([]);
  const [syncStatus, setSyncStatus] = useState<string | null>(null);
  const [tombstones, setTombstones] = useState<Record<string, string>>({});
  const [supabaseUserEmail, setSupabaseUserEmail] = useState<string | null>(null);
  const [membershipStatus, setMembershipStatus] = useState<"unknown" | "authorized" | "unlinked">(
    "unknown"
  );
  const [authChecked, setAuthChecked] = useState<boolean>(() => !getSupabaseClient());

  const supabase = getSupabaseClient();
  const supabaseConfigured = Boolean(supabase);
  const supabaseActive = Boolean(supabase && supabaseUserEmail);

  const supabaseUserEmailRef = useRef<string | null>(null);
  supabaseUserEmailRef.current = supabaseUserEmail;

  const eventsRef = useRef<HealthEvent[]>([]);
  eventsRef.current = events;
  const profileRef = useRef<HealthProfile>(DEFAULT_PROFILE);
  profileRef.current = profile;
  const tombstonesRef = useRef<Record<string, string>>(tombstones);
  tombstonesRef.current = tombstones;
  const syncedIdsRef = useRef<Set<string>>(new Set());
  const dirtyEditIdsRef = useRef<Set<string>>(new Set());
  const supabaseSyncLockRef = useRef<Promise<void> | null>(null);

  const persistSyncedIds = useCallback((ids: Set<string>) => {
    try {
      localStorage.setItem(SYNCED_IDS_KEY, JSON.stringify(Array.from(ids).slice(-4000)));
    } catch {
      // Ignore quota errors
    }
  }, []);

  // Hydrate from localStorage on mount
  useEffect(() => {
    try {
      const savedProfile = localStorage.getItem(PROFILE_KEY);
      if (savedProfile) {
        const parsed = JSON.parse(savedProfile) as Partial<HealthProfile>;
        const validId = parsed.id && UUID_RE.test(parsed.id) ? parsed.id : crypto.randomUUID();
        setProfile({
          ...DEFAULT_PROFILE,
          ...parsed,
          id: validId,
          medications:
            Array.isArray(parsed.medications) && parsed.medications.length > 0
              ? parsed.medications
              : DEFAULT_MEDICATIONS,
        });
      } else {
        setProfile({ ...DEFAULT_PROFILE, id: crypto.randomUUID() });
      }

      const savedEvents = localStorage.getItem(EVENTS_KEY);
      if (savedEvents) {
        setEvents(sortEventsDesc(JSON.parse(savedEvents)));
      }

      const savedTombstones = localStorage.getItem(TOMBSTONES_KEY);
      if (savedTombstones) {
        const parsed = JSON.parse(savedTombstones) as Record<string, string>;
        setTombstones(parsed);
        tombstonesRef.current = parsed;
      }

      const savedSyncedIds = localStorage.getItem(SYNCED_IDS_KEY);
      if (savedSyncedIds) {
        syncedIdsRef.current = new Set(JSON.parse(savedSyncedIds) as string[]);
      }

      const savedTheme = localStorage.getItem(THEME_KEY);
      if (savedTheme === "light" || savedTheme === "dark") {
        setThemeState(savedTheme);
      }
    } catch {
      // Fallback safely if localStorage is unavailable
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
    } catch {
      // Ignore
    }
  }, [profile, ready]);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(EVENTS_KEY, JSON.stringify(events));
    } catch {
      // Ignore
    }
  }, [events, ready]);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(TOMBSTONES_KEY, JSON.stringify(tombstones));
    } catch {
      // Ignore
    }
  }, [tombstones, ready]);

  useEffect(() => {
    if (!ready) return;
    const isDark = theme === "dark";
    document.documentElement.classList.toggle("dark", isDark);
    document.documentElement.style.colorScheme = theme;
    const metaTheme = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.content = isDark ? "#05070d" : "#f8fafc";
    }
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Ignore
    }
  }, [theme, ready]);

  const setTheme = useCallback((nextTheme: ThemeMode) => {
    setThemeState(nextTheme);
  }, []);

  // Restore Supabase Auth session & subscribe to auth state
  useEffect(() => {
    if (!supabase) {
      setAuthChecked(true);
      return;
    }
    let mounted = true;

    void supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      const email = data.session?.user?.email ?? null;
      supabaseUserEmailRef.current = email;
      setSupabaseUserEmail(email);
      setAuthChecked(true);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      const email = session?.user?.email ?? null;
      supabaseUserEmailRef.current = email;
      setSupabaseUserEmail(email);
      if (!email) {
        setSyncStatus(null);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [supabase]);

  const signInSupabase = useCallback(
    async (email: string, password: string): Promise<{ ok: boolean; error?: string }> => {
      if (!supabase) {
        return { ok: false, error: "Supabase is not configured on this deployment." };
      }
      const cleanedEmail = email.trim();
      if (!cleanedEmail || !password) {
        return { ok: false, error: "Enter both email and password." };
      }
      setSyncStatus("Signing in...");
      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanedEmail,
        password,
      });
      if (error) {
        setSyncStatus(null);
        return { ok: false, error: error.message };
      }
      const signedInEmail = data.user?.email ?? cleanedEmail;
      supabaseUserEmailRef.current = signedInEmail;
      setSupabaseUserEmail(signedInEmail);
      return { ok: true };
    },
    [supabase]
  );

  const sendMagicLinkSupabase = useCallback(
    async (email: string): Promise<{ ok: boolean; error?: string }> => {
      if (!supabase) {
        return { ok: false, error: "Supabase is not configured on this deployment." };
      }
      const cleanedEmail = email.trim();
      if (!cleanedEmail) {
        return { ok: false, error: "Enter your authorized email address." };
      }
      const redirectTo = typeof window !== "undefined" ? window.location.origin : undefined;
      const { error } = await supabase.auth.signInWithOtp({
        email: cleanedEmail,
        options: {
          shouldCreateUser: false,
          emailRedirectTo: redirectTo,
        },
      });
      if (error) {
        return { ok: false, error: error.message };
      }
      return { ok: true };
    },
    [supabase]
  );

  const signOutSupabase = useCallback(async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    supabaseUserEmailRef.current = null;
    setSupabaseUserEmail(null);
    setMembershipStatus("unknown");
    setSyncStatus(null);
  }, [supabase]);

  // Discover authorized profile_id(s) from public.profile_members upon sign-in
  useEffect(() => {
    if (!ready || !authChecked || !supabase || !supabaseUserEmail) {
      if (!supabaseUserEmail) setMembershipStatus("unknown");
      return;
    }

    let cancelled = false;
    void supabase
      .from("profile_members")
      .select("profile_id")
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) {
          setMembershipStatus("unknown");
          return;
        }
        const ids = (data ?? [])
          .map((row) => String(row.profile_id))
          .filter((id) => UUID_RE.test(id));
        if (ids.length === 0) {
          setMembershipStatus("unlinked");
          setSyncStatus(
            "Signed in, but this email is not yet linked in public.profile_members (see Settings)."
          );
          return;
        }
        setMembershipStatus("authorized");
        if (!ids.includes(profileRef.current.id)) {
          const matchedId = ids[0];
          const updatedProfile = { ...profileRef.current, id: matchedId };
          profileRef.current = updatedProfile;
          setProfile(updatedProfile);
          syncedIdsRef.current = new Set();
          dirtyEditIdsRef.current = new Set();
          persistSyncedIds(syncedIdsRef.current);
          setEvents([]);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [ready, authChecked, supabase, supabaseUserEmail, persistSyncedIds]);

  const pushEventsInChunks = useCallback(
    async (items: HealthEvent[]): Promise<{ ok: boolean; uploadedIds: Set<string> }> => {
      const uploadedIds = new Set<string>();
      if (!supabase || !supabaseUserEmailRef.current || items.length === 0) {
        return { ok: true, uploadedIds };
      }

      let allOk = true;
      let lastErrorMsg: string | null = null;

      for (let i = 0; i < items.length; i += 200) {
        const chunk = items.slice(i, i + 200);
        const { error } = await supabase.from("health_events").upsert(chunk.map(toEventRow), {
          onConflict: "id",
        });
        if (!error) {
          for (const item of chunk) {
            syncedIdsRef.current.add(item.id);
            dirtyEditIdsRef.current.delete(item.id);
            uploadedIds.add(item.id);
          }
          continue;
        }

        if (error.code && chunk.length > 1) {
          for (const item of chunk) {
            const { error: rowErr } = await supabase
              .from("health_events")
              .upsert(toEventRow(item), { onConflict: "id" });
            if (rowErr) {
              allOk = false;
              lastErrorMsg = rowErr.message;
            } else {
              syncedIdsRef.current.add(item.id);
              dirtyEditIdsRef.current.delete(item.id);
              uploadedIds.add(item.id);
            }
          }
        } else {
          allOk = false;
          lastErrorMsg = error.message;
          break;
        }
      }

      if (uploadedIds.size > 0) {
        persistSyncedIds(syncedIdsRef.current);
      }
      if (!allOk && lastErrorMsg) {
        setSyncStatus(`Sync error: ${lastErrorMsg}`);
      }
      return { ok: allOk, uploadedIds };
    },
    [supabase, persistSyncedIds]
  );

  const syncWithCloud = useCallback(
    async (profileId: string, mergeLocal: boolean) => {
      if (!supabase || !supabaseUserEmailRef.current || !UUID_RE.test(profileId)) return;
      if (supabaseSyncLockRef.current) {
        await supabaseSyncLockRef.current;
        return;
      }

      const task = (async () => {
        const syncedBeforeFetch = new Set(syncedIdsRef.current);

        const [{ data: eventRows, error: eventErr }, { data: profileRow, error: profileErr }] =
          await Promise.all([
            supabase
              .from("health_events")
              .select("*")
              .eq("profile_id", profileId)
              .order("started_at", { ascending: false })
              .limit(2500),
            supabase.from("profiles").select("*").eq("id", profileId).maybeSingle(),
          ]);

        if (eventErr) {
          setSyncStatus(`Sync error: ${eventErr.message}`);
          return;
        }

        if (profileRef.current.id !== profileId) return;

        if (!profileErr && profileRow) {
          setProfile((prev) => {
            if (prev.id !== profileId) return prev;
            return {
              ...prev,
              name: typeof profileRow.name === "string" ? profileRow.name : prev.name,
              deliveryDate:
                typeof profileRow.delivery_date === "string"
                  ? profileRow.delivery_date
                  : prev.deliveryDate,
              volumeUnit:
                profileRow.volume_unit === "ml" || profileRow.volume_unit === "oz"
                  ? (profileRow.volume_unit as VolumeUnit)
                  : prev.volumeUnit,
              distanceUnit:
                profileRow.distance_unit === "km" || profileRow.distance_unit === "mi"
                  ? (profileRow.distance_unit as DistanceUnit)
                  : prev.distanceUnit,
              tempUnit:
                profileRow.temp_unit === "C" || profileRow.temp_unit === "F"
                  ? (profileRow.temp_unit as TempUnit)
                  : prev.tempUnit,
              weightUnit:
                profileRow.weight_unit === "kg" || profileRow.weight_unit === "lbs"
                  ? (profileRow.weight_unit as WeightUnit)
                  : prev.weightUnit,
              waterGoalMl:
                profileRow.water_goal_ml != null
                  ? Number(profileRow.water_goal_ml)
                  : prev.waterGoalMl,
              walkGoalMins:
                profileRow.walk_goal_mins != null
                  ? Number(profileRow.walk_goal_mins)
                  : prev.walkGoalMins,
              sleepGoalHours:
                profileRow.sleep_goal_hours != null
                  ? Number(profileRow.sleep_goal_hours)
                  : prev.sleepGoalHours,
              bpCheckTimes: Array.isArray(profileRow.bp_check_times)
                ? (profileRow.bp_check_times as string[])
                : prev.bpCheckTimes,
              medications:
                Array.isArray(profileRow.medications) && profileRow.medications.length > 0
                  ? (profileRow.medications as MedicationScheduleItem[])
                  : prev.medications,
            };
          });
        } else if (!profileErr && !profileRow && mergeLocal) {
          const currentProf = profileRef.current;
          if (currentProf.id === profileId) {
            const { error: upsertErr } = await supabase
              .from("profiles")
              .upsert(toProfileRow(currentProf), { onConflict: "id" });
            if (upsertErr) {
              setSyncStatus(`Sync error: ${upsertErr.message}`);
              return;
            }
          }
        }

        const rawRemote = (eventRows ?? []).map((r) =>
          fromEventRow(r as Record<string, unknown>)
        );

        const activeTombstones = tombstonesRef.current;
        const pendingRemoteDeletes = rawRemote
          .filter((e) => Boolean(activeTombstones[e.id]))
          .map((e) => e.id);
        if (pendingRemoteDeletes.length > 0) {
          await supabase.from("health_events").delete().in("id", pendingRemoteDeletes);
        }

        const remoteEvents = rawRemote.filter((e) => !activeTombstones[e.id]);
        const remoteById = new Map(remoteEvents.map((e) => [e.id, e]));

        for (const ev of remoteEvents) {
          syncedIdsRef.current.add(ev.id);
        }

        if (mergeLocal) {
          const localForProfile = eventsRef.current.filter(
            (e) => e.profileId === profileId && !activeTombstones[e.id]
          );

          const unsyncedLocal = localForProfile.filter((e) => {
            if (dirtyEditIdsRef.current.has(e.id)) return true;
            const remoteMatch = remoteById.get(e.id);
            if (remoteMatch) {
              return remoteMatch.endedAt === null && e.endedAt !== null;
            }
            return !syncedIdsRef.current.has(e.id);
          });

          let pushedOk = true;
          let uploadedIds = new Set<string>();
          if (unsyncedLocal.length > 0) {
            const res = await pushEventsInChunks(unsyncedLocal);
            pushedOk = res.ok;
            uploadedIds = res.uploadedIds;
          }

          if (profileRef.current.id !== profileId) return;

          const latestTombstones = tombstonesRef.current;
          const latestLocal = eventsRef.current.filter(
            (e) => e.profileId === profileId && !latestTombstones[e.id]
          );
          const localToPreserve = latestLocal.filter((e) => {
            if (dirtyEditIdsRef.current.has(e.id) || uploadedIds.has(e.id)) return true;
            const remoteMatch = remoteById.get(e.id);
            if (remoteMatch) {
              return remoteMatch.endedAt === null && e.endedAt !== null;
            }
            return !syncedBeforeFetch.has(e.id);
          });

          const survivingRemote = remoteEvents.filter((e) => !latestTombstones[e.id]);
          const merged = mergeEvents(localToPreserve, survivingRemote);
          persistSyncedIds(syncedIdsRef.current);

          setEvents(merged);
          if (pushedOk) {
            setSyncStatus(
              uploadedIds.size > 0
                ? `Uploaded ${uploadedIds.size} local log${uploadedIds.size === 1 ? "" : "s"} & synced`
                : "Synced with cloud"
            );
          }
        } else {
          const localToPreserve = eventsRef.current.filter((e) => {
            if (e.profileId !== profileId || activeTombstones[e.id]) return false;
            if (dirtyEditIdsRef.current.has(e.id)) return true;
            const remoteMatch = remoteById.get(e.id);
            if (remoteMatch) {
              return remoteMatch.endedAt === null && e.endedAt !== null;
            }
            return !syncedBeforeFetch.has(e.id);
          });
          persistSyncedIds(syncedIdsRef.current);
          setEvents(mergeEvents(localToPreserve, remoteEvents));
          setSyncStatus("Synced with cloud");
        }
      })();

      supabaseSyncLockRef.current = task;
      try {
        await task;
      } finally {
        if (supabaseSyncLockRef.current === task) {
          supabaseSyncLockRef.current = null;
        }
      }
    },
    [supabase, pushEventsInChunks, persistSyncedIds]
  );

  // Realtime subscription + 10s fallback polling when authenticated with Supabase
  useEffect(() => {
    if (!ready || !authChecked || !supabase || !supabaseUserEmail || !UUID_RE.test(profile.id)) {
      return;
    }

    const activeProfileId = profile.id;
    void syncWithCloud(activeProfileId, true);

    const channel = supabase
      .channel(`lumen-events-${activeProfileId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "health_events",
          filter: `profile_id=eq.${activeProfileId}`,
        },
        () => {
          void syncWithCloud(activeProfileId, false);
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "profiles",
          filter: `id=eq.${activeProfileId}`,
        },
        () => {
          void syncWithCloud(activeProfileId, false);
        }
      )
      .subscribe();

    const onVisible = () => {
      if (document.visibilityState === "visible") {
        void syncWithCloud(activeProfileId, true);
      }
    };
    document.addEventListener("visibilitychange", onVisible);

    const pollId = setInterval(() => {
      if (document.visibilityState === "visible") {
        void syncWithCloud(activeProfileId, true);
      }
    }, 10000);

    return () => {
      clearInterval(pollId);
      document.removeEventListener("visibilitychange", onVisible);
      void supabase.removeChannel(channel);
    };
  }, [ready, authChecked, supabase, supabaseUserEmail, profile.id, syncWithCloud]);

  const upsertRemoteEvent = useCallback(
    async (ev: HealthEvent) => {
      if (!supabase || !supabaseUserEmailRef.current) return;
      const { error } = await supabase
        .from("health_events")
        .upsert(toEventRow(ev), { onConflict: "id" });
      if (error) {
        setSyncStatus(`Sync error: ${error.message}`);
      } else {
        syncedIdsRef.current.add(ev.id);
        dirtyEditIdsRef.current.delete(ev.id);
        persistSyncedIds(syncedIdsRef.current);
        setSyncStatus("Synced with cloud");
      }
    },
    [supabase, persistSyncedIds]
  );

  const appendEvent = useCallback(
    (partial: Omit<HealthEvent, "id" | "profileId" | "loggedBy" | "source"> & {
      loggedBy?: string;
      source?: HealthEvent["source"];
    }) => {
      const ev: HealthEvent = {
        id: crypto.randomUUID(),
        profileId: profileRef.current.id,
        loggedBy: partial.loggedBy ?? profileRef.current.loggerName,
        source: partial.source ?? "app",
        ...partial,
      };
      setEvents((prev) => sortEventsDesc([ev, ...prev]));
      void upsertRemoteEvent(ev);
      return ev;
    },
    [upsertRemoteEvent]
  );

  const updateProfile = useCallback(
    (patch: Partial<HealthProfile>) => {
      const next = { ...profileRef.current, ...patch };
      profileRef.current = next;
      setProfile(next);
      if (supabase && supabaseUserEmailRef.current && UUID_RE.test(next.id)) {
        void supabase
          .from("profiles")
          .upsert(toProfileRow(next), { onConflict: "id" })
          .then(({ error }) => {
            if (error) setSyncStatus(`Sync error: ${error.message}`);
          });
      }
    },
    [supabase]
  );

  const switchProfileId = useCallback(
    (rawNewId: string, moveLocalEvents: boolean): boolean => {
      const cleaned = rawNewId.trim();
      if (!UUID_RE.test(cleaned)) return false;

      const updatedProfile = { ...profileRef.current, id: cleaned };
      profileRef.current = updatedProfile;
      setProfile(updatedProfile);
      syncedIdsRef.current = new Set();
      dirtyEditIdsRef.current = new Set();
      persistSyncedIds(syncedIdsRef.current);

      if (moveLocalEvents) {
        const moved = eventsRef.current.map((e) => ({ ...e, profileId: cleaned }));
        setEvents(moved);
      } else {
        setEvents([]);
      }

      if (supabase && supabaseUserEmailRef.current) {
        void syncWithCloud(cleaned, moveLocalEvents);
      }
      return true;
    },
    [supabase, syncWithCloud, persistSyncedIds]
  );

  const syncNow = useCallback(async () => {
    if (!supabase || !supabaseUserEmailRef.current) return;
    setSyncStatus("Syncing...");
    await syncWithCloud(profileRef.current.id, true);
  }, [supabase, syncWithCloud]);

  const logBp = useCallback(
    (input: {
      systolic: number;
      diastolic: number;
      pulse?: number;
      bpArm?: BpArm;
      bpPosture?: BpPosture;
      notes?: string;
      atIso?: string;
    }) => {
      const at = input.atIso ?? new Date().toISOString();
      appendEvent({
        eventType: "bp",
        startedAt: at,
        endedAt: at,
        systolic: Math.round(input.systolic),
        diastolic: Math.round(input.diastolic),
        pulse: input.pulse && input.pulse > 0 ? Math.round(input.pulse) : undefined,
        bpArm: input.bpArm,
        bpPosture: input.bpPosture,
        notes: input.notes?.trim() || undefined,
      });
    },
    [appendEvent]
  );

  const logMedication = useCallback(
    (input: {
      medScheduleId?: string;
      medSlotTime?: string;
      medName: string;
      medDose?: string;
      isBpMed: boolean;
      notes?: string;
      atIso?: string;
    }) => {
      const at = input.atIso ?? new Date().toISOString();
      appendEvent({
        eventType: "medication",
        startedAt: at,
        endedAt: at,
        medScheduleId: input.medScheduleId,
        medSlotTime: input.medSlotTime,
        medName: input.medName.trim(),
        medDose: input.medDose?.trim() || undefined,
        isBpMed: input.isBpMed,
        notes: input.notes?.trim() || undefined,
      });
    },
    [appendEvent]
  );

  const logWater = useCallback(
    (amountMl: number, atIso?: string, notes?: string) => {
      const at = atIso ?? new Date().toISOString();
      appendEvent({
        eventType: "water",
        startedAt: at,
        endedAt: at,
        amountMl: Math.round(amountMl),
        notes: notes?.trim() || undefined,
      });
    },
    [appendEvent]
  );

  const logQuickWalk = useCallback(
    (input: {
      durationMins: number;
      distanceKm?: number;
      steps?: number;
      effort?: WalkEffort;
      notes?: string;
      endIso?: string;
    }) => {
      const endMs = input.endIso ? new Date(input.endIso).getTime() : Date.now();
      const startMs = endMs - Math.max(1, Math.round(input.durationMins)) * 60000;
      appendEvent({
        eventType: "walk",
        startedAt: new Date(startMs).toISOString(),
        endedAt: new Date(endMs).toISOString(),
        distanceKm:
          input.distanceKm && input.distanceKm > 0
            ? Math.round(input.distanceKm * 100) / 100
            : undefined,
        steps: input.steps && input.steps > 0 ? Math.round(input.steps) : undefined,
        effort: input.effort,
        notes: input.notes?.trim() || undefined,
      });
    },
    [appendEvent]
  );

  const startTimer = useCallback(
    (type: "walk" | "sleep", sleepQuality?: SleepQuality) => {
      appendEvent({
        eventType: type,
        startedAt: new Date().toISOString(),
        endedAt: null,
        sleepQuality: type === "sleep" ? sleepQuality : undefined,
      });
    },
    [appendEvent]
  );

  const stopTimer = useCallback(
    (eventId: string, patch?: Partial<HealthEvent>) => {
      const endedAt = new Date().toISOString();
      let updated: HealthEvent | null = null;
      setEvents((prev) =>
        prev.map((e) => {
          if (e.id !== eventId) return e;
          updated = { ...e, ...patch, endedAt };
          return updated;
        })
      );
      if (updated) {
        dirtyEditIdsRef.current.add(eventId);
        void upsertRemoteEvent(updated);
      }
    },
    [upsertRemoteEvent]
  );

  const logPain = useCallback(
    (painScore: number, painSite?: string, notes?: string, atIso?: string) => {
      const at = atIso ?? new Date().toISOString();
      appendEvent({
        eventType: "pain",
        startedAt: at,
        endedAt: at,
        painScore: Math.max(0, Math.min(10, Math.round(painScore))),
        painSite: painSite?.trim() || undefined,
        notes: notes?.trim() || undefined,
      });
    },
    [appendEvent]
  );

  const logTemp = useCallback(
    (tempC: number, notes?: string, atIso?: string) => {
      const at = atIso ?? new Date().toISOString();
      appendEvent({
        eventType: "temp",
        startedAt: at,
        endedAt: at,
        tempC: Math.round(tempC * 100) / 100,
        notes: notes?.trim() || undefined,
      });
    },
    [appendEvent]
  );

  const logWeight = useCallback(
    (weightKg: number, notes?: string, atIso?: string) => {
      const at = atIso ?? new Date().toISOString();
      appendEvent({
        eventType: "weight",
        startedAt: at,
        endedAt: at,
        weightKg: Math.round(weightKg * 100) / 100,
        notes: notes?.trim() || undefined,
      });
    },
    [appendEvent]
  );

  const logBleeding = useCallback(
    (flow: BleedingFlow, hasClots?: boolean, notes?: string, atIso?: string) => {
      const at = atIso ?? new Date().toISOString();
      appendEvent({
        eventType: "bleeding",
        startedAt: at,
        endedAt: at,
        bleedingFlow: flow,
        hasClots: Boolean(hasClots),
        notes: notes?.trim() || undefined,
      });
    },
    [appendEvent]
  );

  const logMood = useCallback(
    (moodScore: number, moodTags?: string[], notes?: string, atIso?: string) => {
      const at = atIso ?? new Date().toISOString();
      appendEvent({
        eventType: "mood",
        startedAt: at,
        endedAt: at,
        moodScore: Math.max(1, Math.min(5, Math.round(moodScore))),
        moodTags: moodTags && moodTags.length > 0 ? moodTags : undefined,
        notes: notes?.trim() || undefined,
      });
    },
    [appendEvent]
  );

  const logSymptom = useCallback(
    (tags: string[], isWarningSign: boolean, notes?: string, atIso?: string) => {
      const at = atIso ?? new Date().toISOString();
      appendEvent({
        eventType: "symptom",
        startedAt: at,
        endedAt: at,
        symptomTags: tags,
        isWarningSign,
        notes: notes?.trim() || undefined,
      });
    },
    [appendEvent]
  );

  const logNote = useCallback(
    (text: string, atIso?: string) => {
      const cleaned = text.trim();
      if (!cleaned) return;
      const at = atIso ?? new Date().toISOString();
      appendEvent({
        eventType: "note",
        startedAt: at,
        endedAt: at,
        notes: cleaned,
      });
    },
    [appendEvent]
  );

  const addPastEvent = useCallback(
    (event: Omit<HealthEvent, "id" | "profileId">) => {
      appendEvent(event);
    },
    [appendEvent]
  );

  const updateEvent = useCallback(
    (id: string, patch: Partial<HealthEvent>) => {
      let updated: HealthEvent | null = null;
      setEvents((prev) =>
        sortEventsDesc(
          prev.map((e) => {
            if (e.id !== id) return e;
            updated = { ...e, ...patch };
            return updated;
          })
        )
      );
      if (updated) {
        dirtyEditIdsRef.current.add(id);
        void upsertRemoteEvent(updated);
      }
    },
    [upsertRemoteEvent]
  );

  const deleteEvent = useCallback(
    (id: string) => {
      const deletedAt = new Date().toISOString();
      setTombstones((prev) => {
        const next = { ...prev, [id]: deletedAt };
        tombstonesRef.current = next;
        return next;
      });
      dirtyEditIdsRef.current.delete(id);
      setEvents((prev) => prev.filter((e) => e.id !== id));

      if (supabase && supabaseUserEmailRef.current) {
        void supabase
          .from("health_events")
          .delete()
          .eq("id", id)
          .then(({ error }) => {
            if (error) setSyncStatus(`Sync error: ${error.message}`);
          });
      }
    },
    [supabase]
  );

  const loadDemoData = useCallback(() => {
    const demo = generateDemoEvents(profileRef.current.id);
    setEvents((prev) => mergeEvents(demo, prev));
    if (supabase && supabaseUserEmailRef.current) {
      void pushEventsInChunks(demo);
    }
  }, [supabase, pushEventsInChunks]);

  const clearAllEvents = useCallback(() => {
    const deletedAt = new Date().toISOString();
    const newTombstones: Record<string, string> = { ...tombstonesRef.current };
    for (const ev of eventsRef.current) {
      newTombstones[ev.id] = deletedAt;
    }
    tombstonesRef.current = newTombstones;
    setTombstones(newTombstones);
    dirtyEditIdsRef.current.clear();
    setEvents([]);

    if (supabase && supabaseUserEmailRef.current) {
      void supabase
        .from("health_events")
        .delete()
        .eq("profile_id", profileRef.current.id)
        .then(({ error }) => {
          if (error) setSyncStatus(`Sync error: ${error.message}`);
        });
    }
  }, [supabase]);

  return (
    <LumenContext.Provider
      value={{
        ready,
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
        logBp,
        logMedication,
        logWater,
        logQuickWalk,
        startTimer,
        stopTimer,
        logPain,
        logTemp,
        logWeight,
        logBleeding,
        logMood,
        logSymptom,
        logNote,
        addPastEvent,
        updateEvent,
        deleteEvent,
        loadDemoData,
        clearAllEvents,
      }}
    >
      {children}
    </LumenContext.Provider>
  );
}

export function useLumenStore(): LumenContextValue {
  const ctx = useContext(LumenContext);
  if (!ctx) {
    throw new Error("useLumenStore must be used inside LumenProvider");
  }
  return ctx;
}
