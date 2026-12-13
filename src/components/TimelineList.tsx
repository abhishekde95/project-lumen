"use client";

import React, { useState } from "react";
import {
  Activity,
  AlertTriangle,
  Droplet,
  Droplets,
  Footprints,
  HeartPulse,
  Moon,
  Pencil,
  Pill,
  Scale,
  Smile,
  StickyNote,
  Thermometer,
  Trash2,
} from "lucide-react";
import {
  bleedingFlowLabel,
  bpCategoryMeta,
  cToF,
  classifyBp,
  diffMinutes,
  fToC,
  formatDistance,
  formatDuration,
  formatTemp,
  formatTimeShort,
  formatVolume,
  formatWeight,
  isFeverTemp,
  kgToLbs,
  kmToMi,
  lbsToKg,
  miToKm,
  mlToOz,
  MOOD_LABELS,
  ozToMl,
  toLocalDatetimeInput,
} from "@/lib/healthStatus";
import { useLumenStore } from "@/lib/store";
import type { BleedingFlow, HealthEvent, SleepQuality } from "@/lib/types";

interface Props {
  events: HealthEvent[];
}

function EventIcon({ ev }: { ev: HealthEvent }) {
  switch (ev.eventType) {
    case "bp":
      return (
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
          <HeartPulse className="h-4 w-4" />
        </div>
      );
    case "medication":
      return (
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-100 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300">
          <Pill className="h-4 w-4" />
        </div>
      );
    case "water":
      return (
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300">
          <Droplets className="h-4 w-4" />
        </div>
      );
    case "walk":
      return (
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
          <Footprints className="h-4 w-4" />
        </div>
      );
    case "sleep":
      return (
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
          <Moon className="h-4 w-4" />
        </div>
      );
    case "pain":
      return (
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
          <Activity className="h-4 w-4" />
        </div>
      );
    case "temp":
      return (
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-orange-100 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300">
          <Thermometer className="h-4 w-4" />
        </div>
      );
    case "weight":
      return (
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-cyan-100 text-cyan-700 dark:bg-cyan-500/15 dark:text-cyan-300">
          <Scale className="h-4 w-4" />
        </div>
      );
    case "bleeding":
      return (
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-pink-100 text-pink-700 dark:bg-pink-500/15 dark:text-pink-300">
          <Droplet className="h-4 w-4" />
        </div>
      );
    case "mood":
      return (
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300">
          <Smile className="h-4 w-4" />
        </div>
      );
    case "symptom":
      return (
        <div
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
            ev.isWarningSign
              ? "bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300"
              : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
          }`}
        >
          <AlertTriangle className="h-4 w-4" />
        </div>
      );
    case "note":
    default:
      return (
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
          <StickyNote className="h-4 w-4" />
        </div>
      );
  }
}

export function TimelineList({ events }: Props) {
  const { profile, updateEvent, deleteEvent } = useLumenStore();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editStart, setEditStart] = useState("");
  const [editEnd, setEditEnd] = useState("");
  const [editSys, setEditSys] = useState("");
  const [editDia, setEditDia] = useState("");
  const [editPulse, setEditPulse] = useState("");
  const [editMedName, setEditMedName] = useState("");
  const [editMedDose, setEditMedDose] = useState("");
  const [editAmount, setEditAmount] = useState("");
  const [editDist, setEditDist] = useState("");
  const [editSleepQ, setEditSleepQ] = useState<SleepQuality>("restful");
  const [editPain, setEditPain] = useState("");
  const [editPainSite, setEditPainSite] = useState("");
  const [editTemp, setEditTemp] = useState("");
  const [editWeight, setEditWeight] = useState("");
  const [editBleeding, setEditBleeding] = useState<BleedingFlow>("light");
  const [editClots, setEditClots] = useState(false);
  const [editMood, setEditMood] = useState("4");
  const [editNotes, setEditNotes] = useState("");

  const startEditing = (ev: HealthEvent) => {
    setEditingId(ev.id);
    setEditStart(toLocalDatetimeInput(ev.startedAt));
    setEditEnd(ev.endedAt ? toLocalDatetimeInput(ev.endedAt) : "");
    setEditSys(ev.systolic != null ? String(ev.systolic) : "");
    setEditDia(ev.diastolic != null ? String(ev.diastolic) : "");
    setEditPulse(ev.pulse != null ? String(ev.pulse) : "");
    setEditMedName(ev.medName ?? "");
    setEditMedDose(ev.medDose ?? "");
    setEditAmount(
      ev.amountMl
        ? String(profile.volumeUnit === "oz" ? mlToOz(ev.amountMl) : Math.round(ev.amountMl))
        : ""
    );
    setEditDist(
      ev.distanceKm
        ? String(profile.distanceUnit === "mi" ? kmToMi(ev.distanceKm) : ev.distanceKm)
        : ""
    );
    setEditSleepQ(ev.sleepQuality ?? "restful");
    setEditPain(ev.painScore != null ? String(ev.painScore) : "");
    setEditPainSite(ev.painSite ?? "");
    setEditTemp(
      ev.tempC != null
        ? String(profile.tempUnit === "F" ? cToF(ev.tempC) : ev.tempC)
        : ""
    );
    setEditWeight(
      ev.weightKg != null
        ? String(profile.weightUnit === "lbs" ? kgToLbs(ev.weightKg) : ev.weightKg)
        : ""
    );
    setEditBleeding(ev.bleedingFlow ?? "light");
    setEditClots(Boolean(ev.hasClots));
    setEditMood(ev.moodScore != null ? String(ev.moodScore) : "4");
    setEditNotes(ev.notes ?? "");
  };

  const handleSave = (e: React.FormEvent, ev: HealthEvent) => {
    e.preventDefault();
    if (!editStart) return;
    const startIso = new Date(editStart).toISOString();
    const isRange = ev.eventType === "walk" || ev.eventType === "sleep";
    const endedAt = isRange ? (editEnd ? new Date(editEnd).toISOString() : null) : startIso;

    const patch: Partial<HealthEvent> = {
      startedAt: startIso,
      endedAt,
      notes: editNotes.trim() || undefined,
    };

    if (ev.eventType === "bp") {
      patch.systolic = Number(editSys) || ev.systolic;
      patch.diastolic = Number(editDia) || ev.diastolic;
      patch.pulse = Number(editPulse) > 0 ? Math.round(Number(editPulse)) : undefined;
    } else if (ev.eventType === "medication") {
      patch.medName = editMedName.trim() || ev.medName;
      patch.medDose = editMedDose.trim() || undefined;
    } else if (ev.eventType === "water") {
      const val = Number(editAmount);
      if (val > 0) {
        patch.amountMl = profile.volumeUnit === "oz" ? ozToMl(val) : Math.round(val);
      }
    } else if (ev.eventType === "walk") {
      const d = Number(editDist);
      patch.distanceKm =
        d > 0 ? (profile.distanceUnit === "mi" ? miToKm(d) : d) : undefined;
    } else if (ev.eventType === "sleep") {
      patch.sleepQuality = editSleepQ;
    } else if (ev.eventType === "pain") {
      patch.painScore = Math.max(0, Math.min(10, Number(editPain) || 0));
      patch.painSite = editPainSite.trim() || undefined;
    } else if (ev.eventType === "temp") {
      const num = Number(editTemp);
      if (num > 30) patch.tempC = profile.tempUnit === "F" ? fToC(num) : num;
    } else if (ev.eventType === "weight") {
      const num = Number(editWeight);
      if (num > 20) patch.weightKg = profile.weightUnit === "lbs" ? lbsToKg(num) : num;
    } else if (ev.eventType === "bleeding") {
      patch.bleedingFlow = editBleeding;
      patch.hasClots = editClots;
    } else if (ev.eventType === "mood") {
      patch.moodScore = Math.max(1, Math.min(5, Number(editMood) || 3));
    }

    updateEvent(ev.id, patch);
    setEditingId(null);
  };

  if (events.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
        No check-ins logged for today yet. Use the quick actions above to record BP, meds, water,
        walks, sleep, or recovery vitals.
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {events.map((ev) => {
        const isRange = ev.eventType === "walk" || ev.eventType === "sleep";
        const durationMins =
          isRange && ev.endedAt ? diffMinutes(ev.startedAt, new Date(ev.endedAt).getTime()) : null;

        let title = "Entry";
        let badge: { text: string; className: string } | null = null;

        if (ev.eventType === "bp" && ev.systolic != null && ev.diastolic != null) {
          title = `BP ${ev.systolic}/${ev.diastolic} mmHg${ev.pulse ? ` · ${ev.pulse} bpm` : ""}`;
          const meta = bpCategoryMeta(classifyBp(ev.systolic, ev.diastolic));
          badge = { text: meta.shortLabel, className: meta.badgeClass };
        } else if (ev.eventType === "medication") {
          title = `${ev.medName ?? "Medication"}${ev.medDose ? ` · ${ev.medDose}` : ""}`;
          if (ev.isBpMed) {
            badge = {
              text: "BP Med",
              className:
                "bg-teal-100 text-teal-900 dark:bg-teal-500/20 dark:text-teal-200",
            };
          }
        } else if (ev.eventType === "water") {
          title = `Water · ${formatVolume(ev.amountMl, profile.volumeUnit)}`;
        } else if (ev.eventType === "walk") {
          const distStr = formatDistance(ev.distanceKm, profile.distanceUnit);
          title = `${ev.endedAt ? "Walk" : "Walking (active)"}${distStr ? ` · ${distStr}` : ""}`;
        } else if (ev.eventType === "sleep") {
          title = ev.endedAt
            ? `Sleep${ev.sleepQuality ? ` (${ev.sleepQuality})` : ""}`
            : "Sleeping (active)";
        } else if (ev.eventType === "pain") {
          title = `Pain · ${ev.painScore ?? 0}/10${ev.painSite ? ` (${ev.painSite})` : ""}`;
        } else if (ev.eventType === "temp") {
          title = `Temp · ${formatTemp(ev.tempC, profile.tempUnit)}`;
          if (isFeverTemp(ev.tempC)) {
            badge = {
              text: "Fever",
              className: "bg-rose-600 text-white dark:bg-rose-500 dark:text-slate-950",
            };
          }
        } else if (ev.eventType === "weight") {
          title = `Weight · ${formatWeight(ev.weightKg, profile.weightUnit)}`;
        } else if (ev.eventType === "bleeding") {
          title = `Lochia · ${bleedingFlowLabel(ev.bleedingFlow)}${
            ev.hasClots ? " (clots)" : ""
          }`;
        } else if (ev.eventType === "mood") {
          const label = ev.moodScore ? MOOD_LABELS[ev.moodScore]?.label : "";
          title = `Mood · ${ev.moodScore ?? "-"}/5${label ? ` (${label})` : ""}`;
        } else if (ev.eventType === "symptom") {
          title = (ev.symptomTags ?? []).join(", ") || "Symptom";
          if (ev.isWarningSign) {
            badge = {
              text: "Watch",
              className:
                "bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-200",
            };
          }
        } else {
          title = ev.notes?.trim() || "Note";
        }

        const timeLabel =
          isRange && ev.endedAt && ev.endedAt !== ev.startedAt
            ? `${formatTimeShort(ev.startedAt)} – ${formatTimeShort(ev.endedAt)}`
            : formatTimeShort(ev.startedAt);

        const isEditing = editingId === ev.id;

        return (
          <div
            key={ev.id}
            className="rounded-2xl border border-slate-200 bg-white px-3.5 py-3 shadow-sm dark:border-slate-800/80 dark:bg-slate-900/60 dark:shadow-none"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <EventIcon ev={ev} />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                      {title}
                    </span>
                    {badge && (
                      <span className={`rounded-full px-2 py-0.5 text-[10px] ${badge.className}`}>
                        {badge.text}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span>{timeLabel}</span>
                    {durationMins !== null && durationMins > 0 && (
                      <span>· {formatDuration(durationMins)}</span>
                    )}
                    {ev.bpArm && <span>· {ev.bpArm} arm</span>}
                    {ev.bpPosture && <span>· {ev.bpPosture}</span>}
                    {ev.moodTags && ev.moodTags.length > 0 && (
                      <span>· {ev.moodTags.join(", ")}</span>
                    )}
                    {ev.loggedBy && <span>· {ev.loggedBy}</span>}
                  </div>
                  {ev.notes && ev.eventType !== "note" && (
                    <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                      {ev.notes}
                    </div>
                  )}
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => (isEditing ? setEditingId(null) : startEditing(ev))}
                  aria-label="Edit entry"
                  className={`rounded-lg p-2 ${
                    isEditing
                      ? "bg-teal-100 text-teal-700 dark:bg-teal-400/15 dark:text-teal-300"
                      : "text-slate-400 hover:bg-slate-100 hover:text-teal-700 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-teal-300"
                  }`}
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => deleteEvent(ev.id)}
                  aria-label="Delete entry"
                  className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-rose-600 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-rose-400"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>

            {isEditing && (
              <form
                onSubmit={(e) => handleSave(e, ev)}
                className="mt-3 space-y-2.5 border-t border-slate-200 pt-3 text-xs dark:border-slate-800"
              >
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <label className="text-slate-600 dark:text-slate-400">
                    {isRange ? "Start Time" : "Time"}
                    <input
                      type="datetime-local"
                      value={editStart}
                      onChange={(e) => setEditStart(e.target.value)}
                      required
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                    />
                  </label>
                  {isRange && (
                    <label className="text-slate-600 dark:text-slate-400">
                      End Time
                      <input
                        type="datetime-local"
                        value={editEnd}
                        onChange={(e) => setEditEnd(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                      />
                    </label>
                  )}
                </div>

                {ev.eventType === "bp" && (
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="number"
                      value={editSys}
                      onChange={(e) => setEditSys(e.target.value)}
                      placeholder="Systolic"
                      className="rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                    />
                    <input
                      type="number"
                      value={editDia}
                      onChange={(e) => setEditDia(e.target.value)}
                      placeholder="Diastolic"
                      className="rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                    />
                    <input
                      type="number"
                      value={editPulse}
                      onChange={(e) => setEditPulse(e.target.value)}
                      placeholder="Pulse"
                      className="rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                    />
                  </div>
                )}

                {ev.eventType === "medication" && (
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={editMedName}
                      onChange={(e) => setEditMedName(e.target.value)}
                      placeholder="Med name"
                      className="rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                    />
                    <input
                      type="text"
                      value={editMedDose}
                      onChange={(e) => setEditMedDose(e.target.value)}
                      placeholder="Dose"
                      className="rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                    />
                  </div>
                )}

                {ev.eventType === "water" && (
                  <input
                    type="number"
                    value={editAmount}
                    onChange={(e) => setEditAmount(e.target.value)}
                    placeholder={`Amount (${profile.volumeUnit})`}
                    className="w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                  />
                )}

                {ev.eventType === "walk" && (
                  <input
                    type="number"
                    step="0.1"
                    value={editDist}
                    onChange={(e) => setEditDist(e.target.value)}
                    placeholder={`Distance (${profile.distanceUnit})`}
                    className="w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                  />
                )}

                {ev.eventType === "sleep" && (
                  <select
                    value={editSleepQ}
                    onChange={(e) => setEditSleepQ(e.target.value as SleepQuality)}
                    className="w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                  >
                    <option value="restful">Restful</option>
                    <option value="broken">Broken</option>
                    <option value="nap">Nap</option>
                  </select>
                )}

                {ev.eventType === "pain" && (
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      min={0}
                      max={10}
                      value={editPain}
                      onChange={(e) => setEditPain(e.target.value)}
                      placeholder="Pain (0-10)"
                      className="rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                    />
                    <input
                      type="text"
                      value={editPainSite}
                      onChange={(e) => setEditPainSite(e.target.value)}
                      placeholder="Site"
                      className="rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                    />
                  </div>
                )}

                {ev.eventType === "temp" && (
                  <input
                    type="number"
                    step="0.1"
                    value={editTemp}
                    onChange={(e) => setEditTemp(e.target.value)}
                    placeholder={`Temp (°${profile.tempUnit})`}
                    className="w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                  />
                )}

                {ev.eventType === "weight" && (
                  <input
                    type="number"
                    step="0.1"
                    value={editWeight}
                    onChange={(e) => setEditWeight(e.target.value)}
                    placeholder={`Weight (${profile.weightUnit})`}
                    className="w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                  />
                )}

                {ev.eventType === "bleeding" && (
                  <div className="flex items-center gap-3">
                    <select
                      value={editBleeding}
                      onChange={(e) => setEditBleeding(e.target.value as BleedingFlow)}
                      className="flex-1 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                    >
                      <option value="spotting">Spotting</option>
                      <option value="light">Light</option>
                      <option value="moderate">Moderate</option>
                      <option value="heavy">Heavy</option>
                    </select>
                    <label className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                      <input
                        type="checkbox"
                        checked={editClots}
                        onChange={(e) => setEditClots(e.target.checked)}
                        className="accent-pink-500"
                      />
                      Clots
                    </label>
                  </div>
                )}

                {ev.eventType === "mood" && (
                  <select
                    value={editMood}
                    onChange={(e) => setEditMood(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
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
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  placeholder="Notes (optional)"
                  className="w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingId(null)}
                    className="rounded-lg border border-slate-300 bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-lg bg-teal-600 px-3.5 py-1.5 text-xs font-semibold text-white dark:bg-teal-400 dark:text-slate-950"
                  >
                    Save Changes
                  </button>
                </div>
              </form>
            )}
          </div>
        );
      })}
    </div>
  );
}
