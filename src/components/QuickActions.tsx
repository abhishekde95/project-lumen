"use client";

import React, { useEffect, useState } from "react";
import {
  Activity,
  Check,
  Droplet,
  Droplets,
  Footprints,
  HeartPulse,
  Moon,
  Pill,
  Plus,
  Scale,
  Smile,
  Square,
  StickyNote,
  Thermometer,
  Timer,
} from "lucide-react";
import {
  bleedingFlowLabel,
  bpCategoryMeta,
  classifyBp,
  diffMinutes,
  fToC,
  formatDuration,
  formatSlotTime,
  formatTimeShort,
  lbsToKg,
  miToKm,
  MOOD_LABELS,
  MOOD_TAGS,
  ozToMl,
  PAIN_SITES,
  PREECLAMPSIA_WARNING_SYMPTOMS,
  RECOVERY_CHECKIN_CHIPS,
  toLocalDatetimeInput,
  type DashboardStatus,
} from "@/lib/healthStatus";
import { useLumenStore } from "@/lib/store";
import type {
  BleedingFlow,
  BpArm,
  BpPosture,
  HealthEventType,
  SleepQuality,
  WalkEffort,
} from "@/lib/types";

interface Props {
  status: DashboardStatus;
  nowMs: number;
  onToast: (msg: string) => void;
}

const PAST_TYPES: Array<{ type: HealthEventType; label: string }> = [
  { type: "bp", label: "BP" },
  { type: "medication", label: "Med" },
  { type: "water", label: "Water" },
  { type: "walk", label: "Walk" },
  { type: "sleep", label: "Sleep" },
  { type: "pain", label: "Pain" },
  { type: "temp", label: "Temp" },
  { type: "weight", label: "Weight" },
  { type: "bleeding", label: "Lochia" },
  { type: "mood", label: "Mood" },
  { type: "note", label: "Note" },
];

export function QuickActions({ status, nowMs, onToast }: Props) {
  const {
    profile,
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
    deleteEvent,
  } = useLumenStore();

  // Blood Pressure form state
  const [bpSys, setBpSys] = useState("");
  const [bpDia, setBpDia] = useState("");
  const [bpPulse, setBpPulse] = useState("");
  const [bpArm, setBpArm] = useState<BpArm>("left");
  const [bpPosture, setBpPosture] = useState<BpPosture>("sitting");
  const [bpNote, setBpNote] = useState("");
  const [restSecsLeft, setRestSecsLeft] = useState<number | null>(null);

  // Custom / PRN medication drawer
  const [medDrawerOpen, setMedDrawerOpen] = useState(false);
  const [customMedName, setCustomMedName] = useState("");
  const [customMedDose, setCustomMedDose] = useState("");
  const [customMedIsBp, setCustomMedIsBp] = useState(true);

  // Water custom drawer
  const [waterOpen, setWaterOpen] = useState(false);
  const [waterCustom, setWaterCustom] = useState(profile.volumeUnit === "oz" ? "16" : "500");
  const [waterTime, setWaterTime] = useState(() => toLocalDatetimeInput(Date.now()));

  // Sleep quality preference for next timer
  const [sleepQuality, setSleepQuality] = useState<SleepQuality>("restful");

  // Pain & Bleeding state
  const [selectedPainSite, setSelectedPainSite] = useState<string>("");
  const [bleedingClots, setBleedingClots] = useState(false);

  // Temp, Weight, Mood state
  const [tempInput, setTempInput] = useState("");
  const [weightInput, setWeightInput] = useState("");
  const [selectedMoodTags, setSelectedMoodTags] = useState<string[]>([]);

  // Note state
  const [noteInput, setNoteInput] = useState("");

  // Shared Manual Backdate drawer
  const [pastOpen, setPastOpen] = useState(false);
  const [pastType, setPastType] = useState<HealthEventType>("bp");
  const [pastStart, setPastStart] = useState(() => toLocalDatetimeInput(Date.now()));
  const [pastEnd, setPastEnd] = useState(() => toLocalDatetimeInput(Date.now()));
  const [pastSys, setPastSys] = useState("122");
  const [pastDia, setPastDia] = useState("78");
  const [pastPulse, setPastPulse] = useState("");
  const [pastMedName, setPastMedName] = useState("Labetalol");
  const [pastMedDose, setPastMedDose] = useState("200 mg");
  const [pastMedIsBp, setPastMedIsBp] = useState(true);
  const [pastWater, setPastWater] = useState(profile.volumeUnit === "oz" ? "16" : "500");
  const [pastWalkDist, setPastWalkDist] = useState("");
  const [pastWalkEffort, setPastWalkEffort] = useState<WalkEffort>("easy");
  const [pastSleepQuality, setPastSleepQuality] = useState<SleepQuality>("restful");
  const [pastPain, setPastPain] = useState("3");
  const [pastPainSite, setPastPainSite] = useState("");
  const [pastTemp, setPastTemp] = useState(profile.tempUnit === "F" ? "98.4" : "36.9");
  const [pastWeight, setPastWeight] = useState("");
  const [pastBleeding, setPastBleeding] = useState<BleedingFlow>("light");
  const [pastClots, setPastClots] = useState(false);
  const [pastMood, setPastMood] = useState("4");
  const [pastNotes, setPastNotes] = useState("");

  // 5-minute seated BP rest countdown timer
  useEffect(() => {
    if (restSecsLeft === null) return;
    if (restSecsLeft <= 0) {
      setRestSecsLeft(null);
      onToast("5-minute seated rest complete — ready to take BP");
      return;
    }
    const id = setTimeout(() => setRestSecsLeft((s) => (s !== null ? s - 1 : null)), 1000);
    return () => clearTimeout(id);
  }, [restSecsLeft, onToast]);

  const openPastEntry = (type: HealthEventType) => {
    if (pastOpen && pastType === type) {
      setPastOpen(false);
      return;
    }
    const now = Date.now();
    const offsetMins = type === "sleep" ? 120 : type === "walk" ? 20 : 0;
    setPastType(type);
    setPastStart(toLocalDatetimeInput(now - offsetMins * 60000));
    setPastEnd(toLocalDatetimeInput(now));
    setPastNotes("");
    setPastOpen(true);
  };

  const parsedSys = Number(bpSys);
  const parsedDia = Number(bpDia);
  const bpPreviewCat =
    parsedSys >= 60 && parsedSys <= 260 && parsedDia >= 30 && parsedDia <= 180
      ? classifyBp(parsedSys, parsedDia)
      : null;

  const handleBpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!(parsedSys >= 60 && parsedSys <= 260 && parsedDia >= 30 && parsedDia <= 180)) {
      onToast("Enter valid systolic & diastolic values");
      return;
    }
    const pulseVal = Number(bpPulse);
    logBp({
      systolic: parsedSys,
      diastolic: parsedDia,
      pulse: pulseVal > 25 && pulseVal < 240 ? pulseVal : undefined,
      bpArm,
      bpPosture,
      notes: bpNote,
    });
    setBpSys("");
    setBpDia("");
    setBpPulse("");
    setBpNote("");
    setRestSecsLeft(null);
    onToast(`Logged BP ${Math.round(parsedSys)}/${Math.round(parsedDia)} mmHg`);
  };

  const handleCustomMedSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customMedName.trim()) return;
    logMedication({
      medName: customMedName,
      medDose: customMedDose,
      isBpMed: customMedIsBp,
    });
    onToast(`Logged ${customMedName.trim()}${customMedDose ? ` ${customMedDose.trim()}` : ""}`);
    setCustomMedName("");
    setCustomMedDose("");
    setMedDrawerOpen(false);
  };

  const waterPresets = profile.volumeUnit === "oz" ? [8, 12, 16, 24] : [250, 350, 500, 750];

  const handleQuickWater = (val: number, useDrawerTime: boolean) => {
    const ml = profile.volumeUnit === "oz" ? ozToMl(val) : Math.round(val);
    const atIso = useDrawerTime && waterTime ? new Date(waterTime).toISOString() : undefined;
    logWater(ml, atIso);
    setWaterOpen(false);
    onToast(`Logged ${val} ${profile.volumeUnit} water`);
  };

  const handleTempSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(tempInput);
    if (!(num > 30 && num < 115)) return;
    const tempC = profile.tempUnit === "F" ? fToC(num) : num;
    logTemp(tempC);
    setTempInput("");
    onToast(`Logged temperature ${num.toFixed(1)}°${profile.tempUnit}`);
  };

  const handleWeightSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(weightInput);
    if (!(num > 20 && num < 600)) return;
    const kg = profile.weightUnit === "lbs" ? lbsToKg(num) : num;
    logWeight(kg);
    setWeightInput("");
    onToast(`Logged weight ${num.toFixed(1)} ${profile.weightUnit}`);
  };

  const handleMoodLog = (score: number) => {
    logMood(score, selectedMoodTags);
    setSelectedMoodTags([]);
    onToast(`Logged mood: ${score}/5 (${MOOD_LABELS[score]?.label ?? score})`);
  };

  const handleNoteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = noteInput.trim();
    if (!text) return;
    logNote(text);
    setNoteInput("");
    onToast(`Logged note: ${text}`);
  };

  const handlePastSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const startIso = new Date(pastStart).toISOString();
    const isRange = pastType === "walk" || pastType === "sleep";
    const endIso = isRange ? new Date(pastEnd).toISOString() : startIso;

    if (pastType === "bp") {
      const s = Number(pastSys);
      const d = Number(pastDia);
      if (!(s > 0 && d > 0)) return;
      addPastEvent({
        eventType: "bp",
        startedAt: startIso,
        endedAt: startIso,
        systolic: Math.round(s),
        diastolic: Math.round(d),
        pulse: Number(pastPulse) > 0 ? Math.round(Number(pastPulse)) : undefined,
        bpArm,
        bpPosture,
        notes: pastNotes.trim() || undefined,
        source: "app",
      });
    } else if (pastType === "medication") {
      if (!pastMedName.trim()) return;
      addPastEvent({
        eventType: "medication",
        startedAt: startIso,
        endedAt: startIso,
        medName: pastMedName.trim(),
        medDose: pastMedDose.trim() || undefined,
        isBpMed: pastMedIsBp,
        notes: pastNotes.trim() || undefined,
        source: "app",
      });
    } else if (pastType === "water") {
      const val = Number(pastWater);
      if (!(val > 0)) return;
      const ml = profile.volumeUnit === "oz" ? ozToMl(val) : Math.round(val);
      addPastEvent({
        eventType: "water",
        startedAt: startIso,
        endedAt: startIso,
        amountMl: ml,
        notes: pastNotes.trim() || undefined,
        source: "app",
      });
    } else if (pastType === "walk") {
      const distNum = Number(pastWalkDist);
      const distKm =
        distNum > 0 ? (profile.distanceUnit === "mi" ? miToKm(distNum) : distNum) : undefined;
      addPastEvent({
        eventType: "walk",
        startedAt: startIso,
        endedAt: endIso,
        distanceKm: distKm,
        effort: pastWalkEffort,
        notes: pastNotes.trim() || undefined,
        source: "app",
      });
    } else if (pastType === "sleep") {
      addPastEvent({
        eventType: "sleep",
        startedAt: startIso,
        endedAt: endIso,
        sleepQuality: pastSleepQuality,
        notes: pastNotes.trim() || undefined,
        source: "app",
      });
    } else if (pastType === "pain") {
      addPastEvent({
        eventType: "pain",
        startedAt: startIso,
        endedAt: startIso,
        painScore: Math.max(0, Math.min(10, Number(pastPain) || 0)),
        painSite: pastPainSite || undefined,
        notes: pastNotes.trim() || undefined,
        source: "app",
      });
    } else if (pastType === "temp") {
      const num = Number(pastTemp);
      if (!(num > 30)) return;
      addPastEvent({
        eventType: "temp",
        startedAt: startIso,
        endedAt: startIso,
        tempC: profile.tempUnit === "F" ? fToC(num) : num,
        notes: pastNotes.trim() || undefined,
        source: "app",
      });
    } else if (pastType === "weight") {
      const num = Number(pastWeight);
      if (!(num > 20)) return;
      addPastEvent({
        eventType: "weight",
        startedAt: startIso,
        endedAt: startIso,
        weightKg: profile.weightUnit === "lbs" ? lbsToKg(num) : num,
        notes: pastNotes.trim() || undefined,
        source: "app",
      });
    } else if (pastType === "bleeding") {
      addPastEvent({
        eventType: "bleeding",
        startedAt: startIso,
        endedAt: startIso,
        bleedingFlow: pastBleeding,
        hasClots: pastClots,
        notes: pastNotes.trim() || undefined,
        source: "app",
      });
    } else if (pastType === "mood") {
      addPastEvent({
        eventType: "mood",
        startedAt: startIso,
        endedAt: startIso,
        moodScore: Math.max(1, Math.min(5, Number(pastMood) || 3)),
        notes: pastNotes.trim() || undefined,
        source: "app",
      });
    } else {
      if (!pastNotes.trim()) return;
      addPastEvent({
        eventType: "note",
        startedAt: startIso,
        endedAt: startIso,
        notes: pastNotes.trim(),
        source: "app",
      });
    }

    setPastOpen(false);
    setPastNotes("");
    onToast(`Added manual ${pastType} entry`);
  };

  const restDisplay =
    restSecsLeft !== null
      ? `${Math.floor(restSecsLeft / 60)}:${String(restSecsLeft % 60).padStart(2, "0")}`
      : null;

  return (
    <section className="space-y-3">
      {/* 1. Blood Pressure Card */}
      <form
        onSubmit={handleBpSubmit}
        className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-slate-900/75 dark:shadow-none"
      >
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-rose-700 dark:text-rose-300">
            <HeartPulse className="h-3.5 w-3.5" /> Blood Pressure
          </span>
          <div className="flex items-center gap-2">
            {bpPreviewCat && (
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] ${
                  bpCategoryMeta(bpPreviewCat).badgeClass
                }`}
              >
                {bpCategoryMeta(bpPreviewCat).label}
              </span>
            )}
            <button
              type="button"
              onClick={() => setRestSecsLeft((s) => (s === null ? 300 : null))}
              className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium transition ${
                restSecsLeft !== null
                  ? "bg-teal-100 text-teal-800 dark:bg-teal-500/20 dark:text-teal-200"
                  : "bg-slate-100 text-slate-600 hover:text-slate-900 dark:bg-slate-800 dark:text-slate-300"
              }`}
            >
              <Timer className="h-3 w-3" />
              {restDisplay ? `Resting ${restDisplay}` : "5m Rest"}
            </button>
            <button
              type="button"
              onClick={() => openPastEntry("bp")}
              className="flex items-center gap-1 text-xs text-slate-600 hover:text-rose-700 dark:text-slate-300 dark:hover:text-rose-200"
            >
              <Plus className="h-3.5 w-3.5" /> Manual
            </button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <label className="text-[11px] text-slate-500 dark:text-slate-400">
            Systolic (top)
            <input
              type="number"
              inputMode="numeric"
              min={60}
              max={260}
              value={bpSys}
              onChange={(e) => setBpSys(e.target.value)}
              placeholder="120"
              className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-base font-semibold text-slate-900 placeholder:font-normal placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </label>
          <label className="text-[11px] text-slate-500 dark:text-slate-400">
            Diastolic (bot)
            <input
              type="number"
              inputMode="numeric"
              min={30}
              max={180}
              value={bpDia}
              onChange={(e) => setBpDia(e.target.value)}
              placeholder="80"
              className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-base font-semibold text-slate-900 placeholder:font-normal placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </label>
          <label className="text-[11px] text-slate-500 dark:text-slate-400">
            Pulse (opt)
            <input
              type="number"
              inputMode="numeric"
              min={30}
              max={220}
              value={bpPulse}
              onChange={(e) => setBpPulse(e.target.value)}
              placeholder="74"
              className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-base font-semibold text-slate-900 placeholder:font-normal placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </label>
        </div>

        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-[11px] dark:border-slate-800 dark:bg-slate-950">
            {(["left", "right"] as const).map((arm) => (
              <button
                key={arm}
                type="button"
                onClick={() => setBpArm(arm)}
                className={`rounded-md px-2.5 py-1 font-medium capitalize ${
                  bpArm === arm
                    ? "bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white"
                    : "text-slate-500 dark:text-slate-400"
                }`}
              >
                {arm} arm
              </button>
            ))}
          </div>
          <div className="flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-[11px] dark:border-slate-800 dark:bg-slate-950">
            {(["sitting", "lying"] as const).map((pos) => (
              <button
                key={pos}
                type="button"
                onClick={() => setBpPosture(pos)}
                className={`rounded-md px-2.5 py-1 font-medium capitalize ${
                  bpPosture === pos
                    ? "bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white"
                    : "text-slate-500 dark:text-slate-400"
                }`}
              >
                {pos}
              </button>
            ))}
          </div>
          <input
            type="text"
            value={bpNote}
            onChange={(e) => setBpNote(e.target.value)}
            placeholder="Optional note (e.g. after rest)"
            className="min-w-[140px] flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
          <button
            type="submit"
            disabled={!bpSys || !bpDia}
            className="shrink-0 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white active:scale-95 disabled:opacity-40 dark:bg-rose-500 dark:text-slate-950"
          >
            Log BP
          </button>
        </div>
      </form>

      {/* 2. BP Medication & Daily Meds Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-slate-900/75 dark:shadow-none">
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-teal-700 dark:text-teal-300">
            <Pill className="h-3.5 w-3.5" /> BP Medication & Daily Meds
          </span>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMedDrawerOpen((v) => !v)}
              className="text-xs font-medium text-teal-700 hover:underline dark:text-teal-300"
            >
              {medDrawerOpen ? "Close" : "+ Custom / PRN"}
            </button>
            <button
              type="button"
              onClick={() => openPastEntry("medication")}
              className="flex items-center gap-1 text-xs text-slate-600 hover:text-teal-700 dark:text-slate-300 dark:hover:text-teal-200"
            >
              <Plus className="h-3.5 w-3.5" /> Manual
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {[...status.bpMedSlots, ...status.otherMedSlots].map((slot) => {
            const taken = Boolean(slot.takenEvent);
            return (
              <button
                key={slot.key}
                type="button"
                disabled={taken}
                onClick={() => {
                  logMedication({
                    medScheduleId: slot.med.id,
                    medSlotTime: slot.slotTime,
                    medName: slot.med.name,
                    medDose: slot.med.dose,
                    isBpMed: slot.med.isBpMed,
                  });
                  onToast(`Logged ${slot.med.name} ${slot.med.dose}`);
                }}
                className={`flex items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-left transition active:scale-[0.99] ${
                  taken
                    ? "border border-emerald-300 bg-emerald-50/80 text-emerald-900 dark:border-emerald-500/35 dark:bg-emerald-950/30 dark:text-emerald-200"
                    : slot.med.isBpMed
                    ? slot.isDueNow
                      ? "bg-teal-100 text-teal-950 ring-1 ring-teal-500/70 dark:bg-teal-500/20 dark:text-teal-100 dark:ring-teal-400/60"
                      : "bg-slate-100 text-slate-800 ring-1 ring-slate-300/70 dark:bg-slate-800/80 dark:text-slate-200 dark:ring-slate-700"
                    : "border border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-800 dark:bg-slate-950/70 dark:text-slate-200"
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-xs font-semibold">
                    <span className="truncate">{slot.med.name}</span>
                    {slot.med.dose && (
                      <span className="shrink-0 font-normal opacity-80">{slot.med.dose}</span>
                    )}
                    {slot.med.isBpMed && (
                      <span className="rounded bg-teal-600/15 px-1.5 py-0.5 text-[9px] font-bold uppercase text-teal-800 dark:bg-teal-400/20 dark:text-teal-200">
                        BP
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] opacity-75">
                    {taken && slot.takenEvent
                      ? `Taken at ${formatTimeShort(slot.takenEvent.startedAt)}`
                      : `Scheduled ${formatSlotTime(slot.slotTime)}${
                          slot.isDueNow ? " · Due now" : ""
                        }`}
                  </div>
                </div>
                <span className="shrink-0 text-xs font-semibold">
                  {taken ? (
                    <span className="flex items-center gap-1 text-emerald-700 dark:text-emerald-300">
                      <Check className="h-4 w-4" /> Taken
                    </span>
                  ) : (
                    "Tap to log"
                  )}
                </span>
              </button>
            );
          })}
        </div>

        {medDrawerOpen && (
          <form
            onSubmit={handleCustomMedSubmit}
            className="mt-3 space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950/90"
          >
            <div className="flex flex-wrap gap-1.5">
              {[
                { name: "Labetalol", dose: "200 mg", isBp: true },
                { name: "Nifedipine XL", dose: "30 mg", isBp: true },
                { name: "Ibuprofen", dose: "600 mg", isBp: false },
                { name: "Acetaminophen", dose: "500 mg", isBp: false },
                { name: "Stool Softener", dose: "100 mg", isBp: false },
              ].map((preset) => (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() => {
                    setCustomMedName(preset.name);
                    setCustomMedDose(preset.dose);
                    setCustomMedIsBp(preset.isBp);
                  }}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                >
                  {preset.name} {preset.dose}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <input
                type="text"
                required
                value={customMedName}
                onChange={(e) => setCustomMedName(e.target.value)}
                placeholder="Medication name (e.g. Labetalol)"
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
              <input
                type="text"
                value={customMedDose}
                onChange={(e) => setCustomMedDose(e.target.value)}
                placeholder="Dose (e.g. 200 mg)"
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
            <div className="flex items-center justify-between gap-2">
              <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={customMedIsBp}
                  onChange={(e) => setCustomMedIsBp(e.target.checked)}
                  className="rounded border-slate-300 accent-teal-500"
                />
                Count as Blood Pressure Medication
              </label>
              <button
                type="submit"
                className="rounded-lg bg-teal-600 px-4 py-1.5 text-xs font-semibold text-white dark:bg-teal-400 dark:text-slate-950"
              >
                Save Dose
              </button>
            </div>
          </form>
        )}
      </div>

      {/* 3. Water Intake Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-slate-900/75 dark:shadow-none">
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-sky-700 dark:text-sky-300">
            <Droplets className="h-3.5 w-3.5" /> Water Intake (1-Tap)
          </span>
          <button
            type="button"
            onClick={() => openPastEntry("water")}
            className="flex items-center gap-1 text-xs text-slate-600 hover:text-sky-700 dark:text-slate-300 dark:hover:text-sky-200"
          >
            <Plus className="h-3.5 w-3.5" /> Manual
          </button>
        </div>
        <div className="grid grid-cols-5 gap-2">
          {waterPresets.map((amt) => (
            <button
              key={amt}
              type="button"
              onClick={() => handleQuickWater(amt, false)}
              className="rounded-xl bg-sky-100 py-3 text-xs font-semibold text-sky-900 ring-1 ring-sky-400/50 active:scale-95 dark:bg-sky-500/15 dark:text-sky-200 dark:ring-sky-400/35 sm:text-sm"
            >
              +{amt} {profile.volumeUnit}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setWaterOpen((v) => {
                if (!v) setWaterTime(toLocalDatetimeInput(Date.now()));
                return !v;
              });
            }}
            className={`rounded-xl py-3 text-xs font-semibold transition active:scale-95 sm:text-sm ${
              waterOpen
                ? "bg-sky-600 text-white dark:bg-sky-400 dark:text-slate-950"
                : "bg-slate-100 text-slate-800 ring-1 ring-slate-300/80 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-700"
            }`}
          >
            Custom
          </button>
        </div>

        {waterOpen && (
          <div className="mt-3 space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950/90">
            <label className="block text-[11px] text-slate-600 dark:text-slate-400">
              Time
              <input
                type="datetime-local"
                value={waterTime}
                onChange={(e) => setWaterTime(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </label>
            <div className="flex gap-2">
              <input
                type="number"
                step="1"
                min="1"
                value={waterCustom}
                onChange={(e) => setWaterCustom(e.target.value)}
                placeholder={`Amount (${profile.volumeUnit})`}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
              <button
                type="button"
                onClick={() => {
                  const val = Number(waterCustom);
                  if (val > 0) handleQuickWater(val, true);
                }}
                className="shrink-0 rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white dark:bg-sky-400 dark:text-slate-950"
              >
                Save
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 4. Walk + Sleep Row */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {/* Walks */}
        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-slate-900/75 dark:shadow-none">
          <div className="mb-2.5 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
              <Footprints className="h-3.5 w-3.5" /> Walks & Movement
            </span>
            <button
              type="button"
              onClick={() => openPastEntry("walk")}
              className="flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
            >
              <Plus className="h-3.5 w-3.5" /> Manual
            </button>
          </div>
          {status.activeWalk ? (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  deleteEvent(status.activeWalk!.id);
                  onToast("Cancelled walk timer");
                }}
                className="rounded-xl border border-emerald-400 px-3 py-3 text-xs font-semibold text-emerald-800 active:scale-95 dark:border-emerald-400/40 dark:text-emerald-200"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  stopTimer(status.activeWalk!.id, { effort: "easy" });
                  onToast("Logged completed walk");
                }}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-semibold text-white active:scale-95 dark:bg-emerald-400 dark:text-slate-950"
              >
                <Square className="h-4 w-4 fill-current" /> Finish Walk (
                {formatDuration(diffMinutes(status.activeWalk.startedAt, nowMs))})
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => {
                  startTimer("walk");
                  onToast("Started walk timer");
                }}
                className="w-full rounded-xl bg-emerald-100 py-3 text-sm font-semibold text-emerald-900 ring-1 ring-emerald-400/60 active:scale-95 dark:bg-emerald-500/20 dark:text-emerald-200 dark:ring-emerald-400/40"
              >
                Start Live Walk Timer
              </button>
              <div className="grid grid-cols-4 gap-1.5">
                {[10, 15, 20, 30].map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => {
                      logQuickWalk({ durationMins: mins, effort: "easy" });
                      onToast(`Logged ${mins}m walk`);
                    }}
                    className="rounded-lg border border-slate-200 bg-slate-50 py-1.5 text-xs font-semibold text-slate-700 hover:border-emerald-400 active:scale-95 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300"
                  >
                    +{mins}m
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sleep */}
        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-slate-900/75 dark:shadow-none">
          <div className="mb-2.5 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-indigo-700 dark:text-indigo-300">
              <Moon className="h-3.5 w-3.5" /> Sleep / Rest
            </span>
            <button
              type="button"
              onClick={() => openPastEntry("sleep")}
              className="flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
            >
              <Plus className="h-3.5 w-3.5" /> Manual
            </button>
          </div>
          {status.activeSleep ? (
            <div className="space-y-2">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    deleteEvent(status.activeSleep!.id);
                    onToast("Cancelled sleep timer");
                  }}
                  className="rounded-xl border border-indigo-400 px-3 py-3 text-xs font-semibold text-indigo-800 active:scale-95 dark:border-indigo-400/40 dark:text-indigo-200"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    stopTimer(status.activeSleep!.id, { sleepQuality });
                    onToast("Logged wake-up time");
                  }}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-500 py-3 text-sm font-semibold text-white active:scale-95 dark:bg-indigo-400 dark:text-slate-950"
                >
                  <Square className="h-4 w-4 fill-current" /> Wake Up (
                  {formatDuration(diffMinutes(status.activeSleep.startedAt, nowMs))})
                </button>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(["restful", "broken", "nap"] as const).map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => setSleepQuality(q)}
                    className={`rounded-lg py-1 text-[11px] font-medium capitalize ${
                      sleepQuality === q
                        ? "bg-indigo-100 text-indigo-900 ring-1 ring-indigo-400 dark:bg-indigo-500/20 dark:text-indigo-200"
                        : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                    }`}
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => {
                  startTimer("sleep", sleepQuality);
                  onToast("Started sleep timer");
                }}
                className="w-full rounded-xl bg-indigo-100 py-3 text-sm font-semibold text-indigo-900 ring-1 ring-indigo-400/60 active:scale-95 dark:bg-indigo-500/20 dark:text-indigo-200 dark:ring-indigo-400/40"
              >
                Start Sleep Timer
              </button>
              <div className="grid grid-cols-3 gap-1.5">
                {(["restful", "broken", "nap"] as const).map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => setSleepQuality(q)}
                    className={`rounded-lg py-1.5 text-[11px] font-medium capitalize ${
                      sleepQuality === q
                        ? "bg-indigo-100 text-indigo-900 ring-1 ring-indigo-400 dark:bg-indigo-500/20 dark:text-indigo-200"
                        : "border border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400"
                    }`}
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 5. First-Class Postpartum Check-In Cards: Pain & Bleeding + Temp, Weight & Mood */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {/* Pain Level & Bleeding / Lochia */}
        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-slate-900/75 dark:shadow-none">
          {/* Pain Scale */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-300">
                <Activity className="h-3.5 w-3.5" /> Pain Level (0–10)
              </span>
              <button
                type="button"
                onClick={() => openPastEntry("pain")}
                className="flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
              >
                <Plus className="h-3.5 w-3.5" /> Manual
              </button>
            </div>
            <div className="mb-2 flex flex-wrap gap-1">
              {PAIN_SITES.map((site) => (
                <button
                  key={site}
                  type="button"
                  onClick={() => setSelectedPainSite((prev) => (prev === site ? "" : site))}
                  className={`rounded-md px-2 py-0.5 text-[10px] font-medium transition ${
                    selectedPainSite === site
                      ? "bg-amber-200 text-amber-950 dark:bg-amber-500/30 dark:text-amber-100"
                      : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                  }`}
                >
                  {site}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-11 gap-1">
              {Array.from({ length: 11 }, (_, n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => {
                    logPain(n, selectedPainSite || undefined);
                    onToast(
                      `Logged pain ${n}/10${selectedPainSite ? ` (${selectedPainSite})` : ""}`
                    );
                  }}
                  className={`rounded-lg py-2 text-xs font-bold transition active:scale-95 ${
                    n <= 3
                      ? "bg-emerald-100 text-emerald-900 dark:bg-emerald-500/15 dark:text-emerald-200"
                      : n <= 6
                      ? "bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-200"
                      : "bg-rose-100 text-rose-900 dark:bg-rose-500/20 dark:text-rose-200"
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>

          <hr className="border-slate-200 dark:border-slate-800" />

          {/* Bleeding / Lochia */}
          <div>
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-pink-700 dark:text-pink-300">
                <Droplet className="h-3.5 w-3.5" /> Bleeding / Lochia
              </span>
              <label className="flex items-center gap-1.5 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={bleedingClots}
                  onChange={(e) => setBleedingClots(e.target.checked)}
                  className="rounded border-slate-300 accent-pink-500"
                />
                Clots
              </label>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {(["spotting", "light", "moderate", "heavy"] as const).map((flow) => (
                <button
                  key={flow}
                  type="button"
                  onClick={() => {
                    logBleeding(flow, bleedingClots);
                    onToast(
                      `Logged ${bleedingFlowLabel(flow).toLowerCase()} bleeding${
                        bleedingClots ? " (clots)" : ""
                      }`
                    );
                    setBleedingClots(false);
                  }}
                  className={`rounded-xl py-2.5 text-xs font-semibold transition active:scale-95 ${
                    flow === "heavy"
                      ? "bg-rose-100 text-rose-900 ring-1 ring-rose-400/60 dark:bg-rose-500/20 dark:text-rose-200 dark:ring-rose-400/40"
                      : "bg-pink-100 text-pink-900 ring-1 ring-pink-300/60 dark:bg-pink-500/15 dark:text-pink-200 dark:ring-pink-400/30"
                  }`}
                >
                  {bleedingFlowLabel(flow)}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Temperature, Weight & Mood Score */}
        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-slate-900/75 dark:shadow-none">
          {/* Temp + Weight row */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <form onSubmit={handleTempSubmit} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-orange-700 dark:text-orange-300">
                <span className="flex items-center gap-1.5">
                  <Thermometer className="h-3.5 w-3.5" /> Temp (°{profile.tempUnit})
                </span>
              </div>
              <div className="flex gap-1.5">
                <input
                  type="number"
                  step="0.1"
                  inputMode="decimal"
                  value={tempInput}
                  onChange={(e) => setTempInput(e.target.value)}
                  placeholder={profile.tempUnit === "F" ? "98.6" : "37.0"}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-2.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
                <button
                  type="submit"
                  disabled={!tempInput}
                  className="shrink-0 rounded-xl bg-orange-500 px-3 py-2 text-xs font-semibold text-white active:scale-95 disabled:opacity-40 dark:bg-orange-400 dark:text-slate-950"
                >
                  Log
                </button>
              </div>
            </form>

            <form onSubmit={handleWeightSubmit} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-cyan-700 dark:text-cyan-300">
                <span className="flex items-center gap-1.5">
                  <Scale className="h-3.5 w-3.5" /> Weight ({profile.weightUnit})
                </span>
              </div>
              <div className="flex gap-1.5">
                <input
                  type="number"
                  step="0.1"
                  inputMode="decimal"
                  value={weightInput}
                  onChange={(e) => setWeightInput(e.target.value)}
                  placeholder={profile.weightUnit === "lbs" ? "155.0" : "70.3"}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-2.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
                <button
                  type="submit"
                  disabled={!weightInput}
                  className="shrink-0 rounded-xl bg-cyan-600 px-3 py-2 text-xs font-semibold text-white active:scale-95 disabled:opacity-40 dark:bg-cyan-400 dark:text-slate-950"
                >
                  Log
                </button>
              </div>
            </form>
          </div>

          <hr className="border-slate-200 dark:border-slate-800" />

          {/* Mood Score (1-5) */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-violet-700 dark:text-violet-300">
                <Smile className="h-3.5 w-3.5" /> Mood Check-In (1–5)
              </span>
              <span className="text-[10px] text-slate-500 dark:text-slate-400">
                Tap tags (opt), then score
              </span>
            </div>
            <div className="mb-2 flex flex-wrap gap-1">
              {MOOD_TAGS.map((tag) => {
                const active = selectedMoodTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() =>
                      setSelectedMoodTags((prev) =>
                        prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
                      )
                    }
                    className={`rounded-md px-2 py-0.5 text-[10px] font-medium transition ${
                      active
                        ? "bg-violet-200 text-violet-950 dark:bg-violet-500/30 dark:text-violet-100"
                        : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {[1, 2, 3, 4, 5].map((score) => (
                <button
                  key={score}
                  type="button"
                  onClick={() => handleMoodLog(score)}
                  className="flex flex-col items-center rounded-xl bg-violet-100 py-2 text-violet-900 ring-1 ring-violet-300/60 active:scale-95 dark:bg-violet-500/15 dark:text-violet-200 dark:ring-violet-400/30"
                >
                  <span className="text-sm font-bold">{score}</span>
                  <span className="text-[10px] opacity-85">{MOOD_LABELS[score].short}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 6. Symptoms & Recovery Notes Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-slate-900/75 dark:shadow-none">
        <div className="mb-2.5 flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-700 dark:text-slate-300">
            <StickyNote className="h-3.5 w-3.5 text-violet-600 dark:text-violet-300" /> Symptoms &
            Recovery Notes
          </span>
          <button
            type="button"
            onClick={() => openPastEntry("note")}
            className="flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
          >
            <Plus className="h-3.5 w-3.5" /> Manual
          </button>
        </div>

        <form onSubmit={handleNoteSubmit} className="flex gap-2">
          <input
            type="text"
            value={noteInput}
            onChange={(e) => setNoteInput(e.target.value)}
            placeholder="Questions for OB-GYN, med side effects, recovery notes..."
            className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-500"
          />
          <button
            type="submit"
            disabled={!noteInput.trim()}
            className="shrink-0 rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white active:scale-95 disabled:opacity-40 dark:bg-teal-400 dark:text-slate-950"
          >
            Log
          </button>
        </form>

        <div className="mt-2.5 space-y-1.5">
          <div className="text-[10px] font-semibold uppercase tracking-wide text-rose-600 dark:text-rose-400">
            BP / Preeclampsia Watch Symptoms (1-Tap)
          </div>
          <div className="flex flex-wrap gap-1.5">
            {PREECLAMPSIA_WARNING_SYMPTOMS.map((sym) => (
              <button
                key={sym}
                type="button"
                onClick={() => {
                  logSymptom([sym], true);
                  onToast(`Logged warning symptom: ${sym}`);
                }}
                className="rounded-lg border border-rose-300 bg-rose-50 px-2.5 py-1 text-[11px] font-medium text-rose-800 hover:bg-rose-100 active:scale-95 dark:border-rose-500/40 dark:bg-rose-950/30 dark:text-rose-200"
              >
                + {sym}
              </button>
            ))}
          </div>

          <div className="pt-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            General Check-In Chips
          </div>
          <div className="flex flex-wrap gap-1.5">
            {RECOVERY_CHECKIN_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => {
                  logSymptom([chip], false);
                  onToast(`Logged: ${chip}`);
                }}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:border-teal-400 hover:text-teal-800 active:scale-95 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300 dark:hover:border-teal-400/50 dark:hover:text-teal-200"
              >
                + {chip}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Unified Manual Backdating Form */}
      {pastOpen && (
        <form
          onSubmit={handlePastSubmit}
          className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:shadow-none"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Log Past Entry
            </h3>
            <button
              type="button"
              onClick={() => setPastOpen(false)}
              className="text-xs text-slate-500 dark:text-slate-400"
            >
              Cancel
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {PAST_TYPES.map((item) => (
              <button
                key={item.type}
                type="button"
                onClick={() => setPastType(item.type)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                  pastType === item.type
                    ? "bg-teal-500 text-white dark:bg-teal-400 dark:text-slate-950"
                    : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <label className="text-xs text-slate-600 dark:text-slate-400">
              {pastType === "walk" || pastType === "sleep" ? "Start Time" : "Time"}
              <input
                type="datetime-local"
                value={pastStart}
                onChange={(e) => setPastStart(e.target.value)}
                required
                className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </label>
            {(pastType === "walk" || pastType === "sleep") && (
              <label className="text-xs text-slate-600 dark:text-slate-400">
                End Time
                <input
                  type="datetime-local"
                  value={pastEnd}
                  onChange={(e) => setPastEnd(e.target.value)}
                  required
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </label>
            )}
          </div>

          {pastType === "bp" && (
            <div className="grid grid-cols-3 gap-2">
              <input
                type="number"
                required
                value={pastSys}
                onChange={(e) => setPastSys(e.target.value)}
                placeholder="Systolic"
                className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
              <input
                type="number"
                required
                value={pastDia}
                onChange={(e) => setPastDia(e.target.value)}
                placeholder="Diastolic"
                className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
              <input
                type="number"
                value={pastPulse}
                onChange={(e) => setPastPulse(e.target.value)}
                placeholder="Pulse (opt)"
                className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          )}

          {pastType === "medication" && (
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  value={pastMedName}
                  onChange={(e) => setPastMedName(e.target.value)}
                  placeholder="Medication name"
                  className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
                <input
                  type="text"
                  value={pastMedDose}
                  onChange={(e) => setPastMedDose(e.target.value)}
                  placeholder="Dose (e.g. 200 mg)"
                  className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={pastMedIsBp}
                  onChange={(e) => setPastMedIsBp(e.target.checked)}
                  className="accent-teal-500"
                />
                Blood Pressure Medication
              </label>
            </div>
          )}

          {pastType === "water" && (
            <input
              type="number"
              min="1"
              required
              value={pastWater}
              onChange={(e) => setPastWater(e.target.value)}
              placeholder={`Water (${profile.volumeUnit})`}
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          )}

          {pastType === "walk" && (
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                step="0.1"
                value={pastWalkDist}
                onChange={(e) => setPastWalkDist(e.target.value)}
                placeholder={`Distance (${profile.distanceUnit}, opt)`}
                className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
              <select
                value={pastWalkEffort}
                onChange={(e) => setPastWalkEffort(e.target.value as WalkEffort)}
                className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              >
                <option value="easy">Easy pace</option>
                <option value="moderate">Moderate pace</option>
                <option value="tired">Felt tired</option>
              </select>
            </div>
          )}

          {pastType === "sleep" && (
            <select
              value={pastSleepQuality}
              onChange={(e) => setPastSleepQuality(e.target.value as SleepQuality)}
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            >
              <option value="restful">Restful sleep</option>
              <option value="broken">Broken sleep</option>
              <option value="nap">Daytime nap</option>
            </select>
          )}

          {pastType === "pain" && (
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min={0}
                max={10}
                required
                value={pastPain}
                onChange={(e) => setPastPain(e.target.value)}
                placeholder="Pain (0-10)"
                className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
              <input
                type="text"
                value={pastPainSite}
                onChange={(e) => setPastPainSite(e.target.value)}
                placeholder="Site (e.g. Incision)"
                className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          )}

          {pastType === "temp" && (
            <input
              type="number"
              step="0.1"
              required
              value={pastTemp}
              onChange={(e) => setPastTemp(e.target.value)}
              placeholder={`Temperature (°${profile.tempUnit})`}
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          )}

          {pastType === "weight" && (
            <input
              type="number"
              step="0.1"
              required
              value={pastWeight}
              onChange={(e) => setPastWeight(e.target.value)}
              placeholder={`Weight (${profile.weightUnit})`}
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          )}

          {pastType === "bleeding" && (
            <div className="flex items-center gap-3">
              <select
                value={pastBleeding}
                onChange={(e) => setPastBleeding(e.target.value as BleedingFlow)}
                className="flex-1 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              >
                <option value="spotting">Spotting</option>
                <option value="light">Light</option>
                <option value="moderate">Moderate</option>
                <option value="heavy">Heavy</option>
              </select>
              <label className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={pastClots}
                  onChange={(e) => setPastClots(e.target.checked)}
                  className="accent-pink-500"
                />
                Clots
              </label>
            </div>
          )}

          {pastType === "mood" && (
            <select
              value={pastMood}
              onChange={(e) => setPastMood(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            >
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  {n} / 5 — {MOOD_LABELS[n].label}
                </option>
              ))}
            </select>
          )}

          <input
            type="text"
            value={pastNotes}
            onChange={(e) => setPastNotes(e.target.value)}
            required={pastType === "note"}
            placeholder={pastType === "note" ? "Note text" : "Notes (optional)"}
            className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />

          <button
            type="submit"
            className="w-full rounded-xl bg-teal-600 py-2.5 text-sm font-semibold text-white dark:bg-teal-400 dark:text-slate-950"
          >
            Save Entry
          </button>
        </form>
      )}
    </section>
  );
}
