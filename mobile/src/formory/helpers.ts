/** Pure helpers copied from the Formory prototype (components/formory/app.tsx). */
import {
  BODY_PARTS, DEMO_CUES, EXERCISE_CATALOG, isCardioExercise, toLb, ageFromBirthday,
  type BodyPart, type LengthUnit, type WeightUnit,
} from './formory-store'
import type { uiCopy } from './ui-copy'
export { ageFromBirthday }

export type InBodySegments = { rightArm: number | null; leftArm: number | null; trunk: number | null; rightLeg: number | null; leftLeg: number | null }
export type InBodyRead = { unit: 'lb' | 'kg' | null; weight: number | null; skeletalMuscle: number | null; bodyFatPercent: number | null; lean: InBodySegments; fat: InBodySegments }

export function sessionLoad(session: {
  exercise: string;
  unit: "lb" | "kg";
  distanceUnit?: "mi" | "km";
  sets: { reps: number; weight: number; minutes?: number; distance?: number }[];
}) {
  if (isCardioExercise(session.exercise)) {
    const minutes = session.sets.reduce((sum, set) => sum + (set.minutes ?? 0), 0);
    const distance = session.sets.reduce((sum, set) => sum + (set.distance ?? 0), 0);
    return distance > 0 ? `${minutes} min · ${distance} ${session.distanceUnit ?? "mi"}` : `${minutes} min`;
  }
  let best = { lb: -1, reps: 0, weight: 0 };
  for (const set of session.sets) {
    if (set.minutes != null) continue;
    const lb = toLb(set.weight, session.unit);
    if (lb > best.lb || (lb === best.lb && set.reps > best.reps)) {
      best = { lb, reps: set.reps, weight: set.weight };
    }
  }
  if (best.lb < 0) return `${session.sets.length} set${session.sets.length === 1 ? "" : "s"}`;
  return `${best.weight} ${session.unit} × ${best.reps}`;
}

export function workoutSummary(session: {
  exercise: string;
  unit: "lb" | "kg";
  distanceUnit?: "mi" | "km";
  sets: { reps: number; weight: number; minutes?: number; distance?: number }[];
}) {
  return `${session.exercise} · ${sessionLoad(session)}`;
}

export function recordSummary(
  session: {
    exercise: string;
    unit: "lb" | "kg";
    distanceUnit?: "mi" | "km";
    sets: { reps: number; weight: number; minutes?: number; distance?: number }[];
  },
  prior: {
    exercise: string;
    unit: "lb" | "kg";
    distanceUnit?: "mi" | "km";
    sets: { reps: number; weight: number; minutes?: number; distance?: number }[];
  }[],
) {
  if (!prior.length) return "";
  if (isCardioExercise(session.exercise)) {
    const minutes = session.sets.reduce((sum, set) => sum + (set.minutes ?? 0), 0);
    const distance = session.sets.reduce((sum, set) => sum + (set.distance ?? 0), 0);
    const best = prior.reduce(
      (mark, row) => {
        const rowMinutes = row.sets.reduce((sum, set) => sum + (set.minutes ?? 0), 0);
        const rowDistance = row.sets.reduce((sum, set) => sum + (set.distance ?? 0), 0);
        if (rowMinutes > mark.minutes || (rowMinutes === mark.minutes && rowDistance > mark.distance)) {
          return { minutes: rowMinutes, distance: rowDistance };
        }
        return mark;
      },
      { minutes: 0, distance: 0 },
    );
    if (minutes < best.minutes || (minutes === best.minutes && distance <= best.distance)) return "";
    return distance > 0
      ? `${session.exercise} · ${minutes} min · ${distance} ${session.distanceUnit ?? "mi"}`
      : `${session.exercise} · ${minutes} min`;
  }
  let bestSet = { lb: -1, reps: 0, weight: 0 };
  for (const set of session.sets) {
    const lb = toLb(set.weight, session.unit);
    if (lb > bestSet.lb || (lb === bestSet.lb && set.reps > bestSet.reps)) {
      bestSet = { lb, reps: set.reps, weight: set.weight };
    }
  }
  let previous = { lb: -1, reps: 0 };
  for (const row of prior) {
    for (const set of row.sets) {
      const lb = toLb(set.weight, row.unit);
      if (lb > previous.lb || (lb === previous.lb && set.reps > previous.reps)) previous = { lb, reps: set.reps };
    }
  }
  if (bestSet.lb < previous.lb || (bestSet.lb === previous.lb && bestSet.reps <= previous.reps)) return "";
  return `${session.exercise} · ${bestSet.weight} ${session.unit} × ${bestSet.reps}`;
}

export function ago(iso: string) {
  const mins = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.round(hours / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
}

export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function splitBirthday(iso: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return { day: "", month: "", year: "" };
  return { year: String(Number(match[1])), month: String(Number(match[2])), day: String(Number(match[3])) };
}

export function daysInMonth(year: number, month: number) {
  if (month < 1 || month > 12) return 31;
  return new Date(year, month, 0).getDate();
}

export function birthdayLabel(iso: string | undefined) {
  const age = ageFromBirthday(iso ?? "");
  if (age == null || !iso) return "—";
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function partOf(name: string): BodyPart | null {
  for (const part of BODY_PARTS) {
    if ((EXERCISE_CATALOG[part] as readonly string[]).includes(name)) return part;
  }
  return null;
}

export function frameHint(name: string, form: ReturnType<typeof uiCopy>["form"]) {
  if (isCardioExercise(name)) {
    if (name === "Run" || name === "Jump Rope" || name === "Jump") return form.sideStride;
    return form.sideCardio;
  }
  if (name === "Bench Press" || name === "Incline Press" || name === "Machine Chest Press") {
    return form.press;
  }
  if (
    name === "Back Squat" ||
    name === "Deadlift" ||
    name === "Lunge" ||
    name === "Hip Thrust" ||
    name === "Leg Press" ||
    name === "Calf Raise" ||
    name === "Plank" ||
    name === "Dead Bug" ||
    name === "Push-up"
  ) {
    return form.sideBody;
  }
  if (name.includes("Curl") || name.includes("Pushdown") || name.includes("Extension") || name.includes("Dip")) {
    return form.arm;
  }
  return form.joints;
}

export function cueFor(name: string): [string, string] {
  return DEMO_CUES[name] ?? (isCardioExercise(name)
    ? ["Keep the same pace through the clip.", "Stay tall instead of folding forward."]
    : [`Move through ${name} on a steady path.`, "Keep the working joints inside the frame."]);
}

export function optionalMacro(raw: string): number | null | "bad" {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const value = Number(trimmed);
  if (!Number.isFinite(value) || value < 0) return "bad";
  return value;
}

export const SEGMENT_PARTS = [
  ["rightArm", "Right arm"],
  ["leftArm", "Left arm"],
  ["trunk", "Trunk"],
  ["rightLeg", "Right leg"],
  ["leftLeg", "Left leg"],
] as const;

export type SegKey = (typeof SEGMENT_PARTS)[number][0];
export type SegForm = Record<SegKey, string>;

export function emptySeg(): SegForm {
  return { rightArm: "", leftArm: "", trunk: "", rightLeg: "", leftLeg: "" };
}

export function optionalNum(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const value = Number(trimmed);
  return Number.isFinite(value) ? value : null;
}

export function segNums(form: SegForm) {
  return {
    rightArm: optionalNum(form.rightArm),
    leftArm: optionalNum(form.leftArm),
    trunk: optionalNum(form.trunk),
    rightLeg: optionalNum(form.rightLeg),
    leftLeg: optionalNum(form.leftLeg),
  };
}

export function showMass(value: number | null, from: "lb" | "kg" | null, to: "lb" | "kg"): string {
  if (value == null) return "";
  const converted = !from || from === to ? value : from === "kg" ? value * 2.20462 : value / 2.20462;
  const rounded = Math.round(converted * 10) / 10;
  return String(rounded);
}

export function fillSeg(seg: InBodySegments, from: "lb" | "kg" | null, to: "lb" | "kg"): SegForm {
  return {
    rightArm: showMass(seg.rightArm, from, to),
    leftArm: showMass(seg.leftArm, from, to),
    trunk: showMass(seg.trunk, from, to),
    rightLeg: showMass(seg.rightLeg, from, to),
    leftLeg: showMass(seg.leftLeg, from, to),
  };
}

export function weekDays() {
  const now = new Date();
  const start = new Date(now);
  start.setDate(now.getDate() - now.getDay());
  const labels = ["S", "M", "T", "W", "T", "F", "S"];
  return labels.map((label, i) => {
    const date = new Date(start);
    date.setDate(start.getDate() + i);
    return { label, date };
  });
}

export function formatClock(total: number) {
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function shiftLength(value: string, from: LengthUnit, to: LengthUnit) {
  if (from === to || value.trim() === "") return value;
  const n = Number(value);
  if (!Number.isFinite(n)) return value;
  const next = from === "in" ? n * 2.54 : n / 2.54;
  return String(Math.round(next * 10) / 10);
}

export function shiftMass(value: string, from: WeightUnit, to: WeightUnit) {
  if (from === to || value.trim() === "") return value;
  const n = Number(value);
  if (!Number.isFinite(n)) return value;
  const next = from === "lb" ? n / 2.20462 : n * 2.20462;
  return String(Math.round(next * 10) / 10);
}

export function shiftSeg(seg: SegForm, from: WeightUnit, to: WeightUnit): SegForm {
  return {
    rightArm: shiftMass(seg.rightArm, from, to),
    leftArm: shiftMass(seg.leftArm, from, to),
    trunk: shiftMass(seg.trunk, from, to),
    rightLeg: shiftMass(seg.rightLeg, from, to),
    leftLeg: shiftMass(seg.leftLeg, from, to),
  };
}

