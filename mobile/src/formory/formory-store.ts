import { create } from "zustand";
import { answerCoach, coachWhen, type CoachAction, type CoachIntent } from "./coach";
import { streamAnalysis } from "../lib/streaming";
import { isLocale, type Locale } from "./i18n";
import { persist, createJSONStorage } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";

export type WeightUnit = "lb" | "kg";
export type LengthUnit = "in" | "cm";
export type ThemeMode = "light" | "dark" | "system";
export type Goal =
  | "fat-loss"
  | "muscle"
  | "strength"
  | "endurance"
  | "health"
  | "performance"
  | "rehab";
export type Equipment = "bodyweight" | "dumbbells" | "barbell" | "gym" | "bands";
export type Sex = "unspecified" | "male" | "female" | "nonbinary";
export type FitnessLevel = "beginner" | "intermediate" | "advanced";
export type Feel = "strong" | "steady" | "hard";
export type MealType = "breakfast" | "lunch" | "dinner" | "snack";

export type SetLine = {
  reps: number;
  weight: number;
  minutes?: number;
  distance?: number;
};

export type DistanceUnit = "mi" | "km";

export type Session = {
  id: string;
  exercise: string;
  at: string;
  unit: WeightUnit;
  distanceUnit?: DistanceUnit;
  sets: SetLine[];
  feel: Feel | null;
};

export type Meal = {
  id: string;
  name: string;
  note: string;
  type: MealType;
  at: string;
  low: number;
  high: number;
  photoName: string | null;
  calories?: number | null;
  protein?: number | null;
  carbs?: number | null;
  fat?: number | null;
  /** Its own icon: an SVG drawn from the description, or a JPEG thumbnail of the photo. */
  icon?: string | null;
  /** True while the icon is being made; Social waits for it before posting. */
  iconPending?: boolean;
};

export type BodySegments = {
  rightArm: number | null;
  leftArm: number | null;
  trunk: number | null;
  rightLeg: number | null;
  leftLeg: number | null;
};

export type WeighIn = {
  id: string;
  at: string;
  weight: number;
  unit: WeightUnit;
  skeletalMuscle?: number | null;
  bodyFat?: number | null;
  lean?: BodySegments | null;
  fat?: BodySegments | null;
  source?: "typed" | "inbody";
};

export type ChatMessage = {
  id: string;
  role: "user" | "coach";
  text: string;
  action?: CoachAction | null;
  pending?: boolean;
};

export type NutritionTarget = {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  weight?: number;
  weightUnit?: WeightUnit;
  bmr?: number;
  tdee?: number;
};

export type SocialSelf = {
  id: string;
  code: string;
  since: string;
};

export type FormCue = {
  id: string;
  exercise: string;
  cues: string[];
  at: string;
};

type Profile = {
  name: string;
  sex: Sex;
  birthday: string;
  age: string;
  height: string;
  weight: string;
  fitness: FitnessLevel;
  goal: Goal;
  daysPerWeek: string;
  equipment: Equipment;
  signIn: "apple" | "google" | null;
};

type State = {
  onboarded: boolean;
  introSeen: boolean;
  profile: Profile;
  units: { weight: WeightUnit; length: LengthUnit };
  theme: ThemeMode;
  locale: Locale;
  sessions: Session[];
  meals: Meal[];
  weighIns: WeighIn[];
  nutritionTarget: NutritionTarget | null;
  socialSelf: SocialSelf | null;
  coach: ChatMessage[];
  persona: number;
  lastCue: FormCue | null;
  restEndsAt: number | null;
  restPaused: number | null;
  restTotal: number;
  finishOnboarding: (profile: Profile) => void;
  updateProfile: (patch: Partial<Profile>) => void;
  dismissIntro: () => void;
  setUnits: (patch: Partial<State["units"]>) => void;
  setTheme: (theme: ThemeMode) => void;
  setLocale: (locale: Locale) => void;
  setPersona: (persona: number) => void;
  addSession: (session: Omit<Session, "id" | "at" | "feel"> & { feel?: Feel | null }) => void;
  setFeel: (id: string, feel: Feel) => void;
  addMeal: (meal: Omit<Meal, "id" | "at">) => string;
  updateMeal: (mealId: string, patch: Partial<Meal>) => void;
  setNutritionTarget: (target: NutritionTarget) => void;
  addWeighIn: (entry: Omit<WeighIn, "id" | "at">) => void;
  updateWeighIn: (id: string, entry: Omit<WeighIn, "id" | "at">) => void;
  setLastCue: (cue: Omit<FormCue, "id" | "at">) => void;
  sendCoach: (text: string, intent?: CoachIntent) => void;
  startRest: (seconds: number) => void;
  setRestLength: (seconds: number) => void;
  adjustRest: (deltaSeconds: number) => void;
  pauseRest: () => void;
  resumeRest: () => void;
  clearRest: () => void;
  setSocialSelf: (self: SocialSelf) => void;
  resetDevice: () => void;
};

const starterCoach: ChatMessage = {
  id: "hello",
  role: "coach",
  text: "Here to coach, not to diagnose. Ask about a lift, a meal, or what to log today.",
};

function id() {
  return Math.random().toString(36).slice(2, 10);
}

function replyFor(text: string, intent: CoachIntent | undefined, state: {
  locale: Locale;
  persona: number;
  sessions: Session[];
  meals: Meal[];
  nutritionTarget: NutritionTarget | null;
  units: { weight: WeightUnit };
  profile: Profile;
  weighIns: WeighIn[];
}): { text: string; action: CoachAction | null } {
  const today = dayKey();
  const last = state.sessions[0] ?? null;
  const mealsToday = state.meals.filter((meal) => dayKey(meal.at) === today);
  const latest = state.weighIns[0];
  const body = latest
    ? weightKg(latest.weight, latest.unit)
    : weightKg(Number(state.profile.weight), state.units.weight);
  const burned = state.sessions
    .filter((session) => dayKey(session.at) === today)
    .reduce((total, session) => total + sessionBurn(session, body), 0);
  const living = state.nutritionTarget?.bmr ? Math.round(state.nutritionTarget.bmr * 1.2) : 0;
  const eaten = mealsToday.reduce((total, meal) => total + (meal.calories ?? 0), 0);
  const same = last ? state.sessions.filter((session) => session.exercise === last.exercise) : [];
  const score = last ? sessionScore(last) : null;
  const prior = last
    ? same.slice(1).reduce((best, session) => Math.max(best, sessionScore(session).value), 0)
    : 0;
  const record = !score || score.value <= 0 ? "none" : score.value > prior ? "yes" : "no";
  const best =
    score?.kind === "min" ? `${Math.round(prior)} min` : score?.kind === "reps" ? `${Math.round(prior)} reps` : formatFromLb(prior, state.units.weight);
  return answerCoach({
    locale: state.locale,
    persona: state.persona,
    text,
    intent,
    lastExercise: last?.exercise ?? null,
    lastWhen: last ? coachWhen(last.at, state.locale) : null,
    lastToday: last ? dayKey(last.at) === today : false,
    record,
    bestLabel: best,
    proteinEaten: Math.round(mealsToday.reduce((total, meal) => total + (meal.protein ?? 0), 0)),
    proteinTarget: state.nutritionTarget?.protein ?? null,
    balance: state.nutritionTarget?.bmr ? Math.round(eaten - (living + burned)) : null,
    mealToday: mealsToday.length > 0,
  });
}

/** A few facts about the user's day for the AI coach (no names, no account data). */
function coachContext(state: State): string {
  const today = dayKey();
  const mealsToday = state.meals.filter((meal) => dayKey(meal.at) === today);
  const kcal = Math.round(mealsToday.reduce((t, m) => t + (m.calories ?? 0), 0));
  const protein = Math.round(mealsToday.reduce((t, m) => t + (m.protein ?? 0), 0));
  const target = state.nutritionTarget;
  const latest = state.weighIns[0];
  const recent = state.sessions.slice(0, 5).map((s) => `${s.exercise} (${coachWhen(s.at, "en")}, ${s.sets.length} sets)`);
  const pr = state.profile;
  return [
    `Goal: ${pr.goal}. Level: ${pr.fitness}. Trains ${pr.daysPerWeek || "?"} days/week. Equipment: ${pr.equipment}. Sex: ${pr.sex}.${pr.age ? ` Age: ${pr.age}.` : ""}`,
    `Units: ${state.units.weight}, ${state.units.length}.`,
    latest ? `Latest weigh-in: ${latest.weight} ${latest.unit}${latest.bodyFat != null ? `, ${latest.bodyFat}% fat` : ""}.` : pr.weight ? `Weight: ${pr.weight} ${state.units.weight}.` : "",
    `Today eaten: ${kcal} kcal, ${protein} g protein${target ? ` (target ${target.calories} kcal, ${target.protein} g protein)` : ""}. Meals logged today: ${mealsToday.length}.`,
    recent.length ? `Recent workouts: ${recent.join("; ")}.` : "No workouts logged yet.",
  ].filter(Boolean).join("\n");
}

function sessionScore(session: Session): { kind: "min" | "mass" | "reps"; value: number } {
  if (session.sets.some((set) => (set.minutes ?? 0) > 0 || (set.distance ?? 0) > 0)) {
    return { kind: "min", value: session.sets.reduce((total, set) => total + (set.minutes ?? 0), 0) };
  }
  const loaded = Math.max(0, ...session.sets.map((set) => toLb(set.weight, session.unit)));
  if (loaded > 0) return { kind: "mass", value: loaded };
  return { kind: "reps", value: session.sets.reduce((total, set) => total + set.reps, 0) };
}

function formatFromLb(lb: number, unit: WeightUnit) {
  const shown = unit === "kg" ? lb / 2.20462 : lb;
  return `${Math.round(shown * 10) / 10} ${unit}`;
}

const fresh = {
  onboarded: false,
  introSeen: false,
  profile: {
    name: "",
    sex: "unspecified" as Sex,
    birthday: "",
    age: "",
    height: "",
    weight: "",
    fitness: "beginner" as FitnessLevel,
    goal: "health" as Goal,
    daysPerWeek: "",
    equipment: "bodyweight" as Equipment,
    signIn: null,
  },
  units: { weight: "kg" as WeightUnit, length: "cm" as LengthUnit },
  theme: "light" as ThemeMode,
  locale: "en" as Locale,
  sessions: [] as Session[],
  meals: [] as Meal[],
  weighIns: [] as WeighIn[],
  nutritionTarget: null as NutritionTarget | null,
  socialSelf: null as SocialSelf | null,
  coach: [starterCoach],
  persona: 72,
  lastCue: null as FormCue | null,
  restEndsAt: null as number | null,
  restPaused: null as number | null,
  restTotal: 90,
};

export const useFormory = create<State>()(
  persist(
    (set, get) => ({
      ...fresh,
      finishOnboarding: (profile) => set({ onboarded: true, introSeen: false, profile }),
      updateProfile: (patch) => set({ profile: { ...get().profile, ...patch } }),
      dismissIntro: () => set({ introSeen: true }),
      setUnits: (patch) => set({ units: { ...get().units, ...patch } }),
      setTheme: (theme) => set({ theme }),
      setLocale: (locale) => set({ locale }),
      setPersona: (persona) => set({ persona }),
      addSession: (session) =>
        set({
          sessions: [
            {
              ...session,
              feel: session.feel ?? null,
              id: id(),
              at: new Date().toISOString(),
            },
            ...get().sessions,
          ],
        }),
      setFeel: (sid, feel) =>
        set({
          sessions: get().sessions.map((s) => (s.id === sid ? { ...s, feel } : s)),
        }),
      addMeal: (meal) => {
        const mealId = id();
        set({ meals: [{ ...meal, id: mealId, at: new Date().toISOString() }, ...get().meals] });
        return mealId;
      },
      updateMeal: (mealId, patch) =>
        set({ meals: get().meals.map((m) => (m.id === mealId ? { ...m, ...patch } : m)) }),
      setNutritionTarget: (target) => set({ nutritionTarget: target }),
      addWeighIn: (entry) =>
        set({
          weighIns: [{ ...entry, id: id(), at: new Date().toISOString() }, ...get().weighIns],
        }),
      updateWeighIn: (wid, entry) =>
        set({
          weighIns: get().weighIns.map((row) => (row.id === wid ? { ...row, ...entry } : row)),
        }),
      setLastCue: (cue) =>
        set({ lastCue: { ...cue, id: id(), at: new Date().toISOString() } }),
      sendCoach: (text, intent) => {
        const trimmed = text.trim();
        if (!trimmed) return;
        // Quick prompts keep the prototype's instant answers (they carry an action button).
        if (intent) {
          const reply = replyFor(trimmed, intent, get());
          set({
            coach: [
              ...get().coach,
              { id: id(), role: "user", text: trimmed },
              { id: id(), role: "coach", text: reply.text, action: reply.action },
            ],
          });
          return;
        }
        // Free questions go to the AI coach, with a short summary of the user's day.
        const replyId = id();
        const history = [...get().coach.filter((m) => m.id !== "hello" && !m.pending && m.text), { id: id(), role: "user" as const, text: trimmed }];
        set({ coach: [...get().coach, history[history.length - 1], { id: replyId, role: "coach", text: "", pending: true }] });
        const patch = (fields: Partial<ChatMessage>) =>
          set({ coach: get().coach.map((m) => (m.id === replyId ? { ...m, ...fields } : m)) });
        const form = new FormData();
        form.append("messages", JSON.stringify(history.slice(-12).map((m) => ({ role: m.role === "user" ? "user" : "model", text: m.text }))));
        const persona = get().persona;
        form.append("gentle", String(persona));
        form.append("encourage", String(Math.max(30, persona)));
        form.append("brevity", "60");
        form.append("locale", get().locale);
        form.append("context", coachContext(get()));
        streamAnalysis("/api/coach", form, (full) => patch({ text: full }), 60000)
          .then((full) => patch({ text: full.replace(/\n\nError:.*$/s, "").trim() || replyFor(trimmed, undefined, get()).text, pending: false }))
          .catch(() => {
            const fallback = replyFor(trimmed, undefined, get());
            patch({ text: fallback.text, action: fallback.action, pending: false });
          });
      },
      startRest: (seconds) =>
        set({
          restEndsAt: Date.now() + clamp(Math.round(seconds), 5, 1800) * 1000,
          restTotal: clamp(Math.round(seconds), 5, 1800),
          restPaused: null,
        }),
      setRestLength: (seconds) =>
        set({ restTotal: clamp(Math.round(seconds), 5, 1800), restEndsAt: null, restPaused: null }),
      adjustRest: (deltaSeconds) => {
        const { restEndsAt, restTotal, restPaused } = get();
        const now = Date.now();
        if (restPaused != null) {
          const next = restPaused + deltaSeconds;
          if (next <= 0) {
            set({ restPaused: null, restEndsAt: now });
            return;
          }
          const left = clamp(next, 1, 1800);
          set({ restPaused: left, restTotal: Math.max(restTotal, left) });
          return;
        }
        const running = restEndsAt != null && restEndsAt > now;
        if (!running) {
          set({ restTotal: clamp(restTotal + deltaSeconds, 5, 1800), restEndsAt: null, restPaused: null });
          return;
        }
        const nextEnds = restEndsAt + deltaSeconds * 1000;
        if (nextEnds <= now) {
          set({ restEndsAt: now, restPaused: null });
          return;
        }
        const nextLeft = Math.ceil((nextEnds - now) / 1000);
        set({
          restEndsAt: nextEnds,
          restTotal: Math.max(restTotal, nextLeft),
          restPaused: null,
        });
      },
      pauseRest: () => {
        const { restEndsAt, restPaused } = get();
        if (restPaused != null || restEndsAt == null || restEndsAt <= Date.now()) return;
        const left = Math.max(1, Math.ceil((restEndsAt - Date.now()) / 1000));
        set({ restEndsAt: null, restPaused: left });
      },
      resumeRest: () => {
        const { restPaused } = get();
        if (restPaused == null || restPaused <= 0) return;
        set({ restEndsAt: Date.now() + restPaused * 1000, restPaused: null });
      },
      clearRest: () => set({ restEndsAt: null, restPaused: null }),
      setSocialSelf: (self) => set({ socialSelf: self }),
      resetDevice: () => set({ ...fresh, coach: [{ ...starterCoach }] }),
    }),
    {
      // karmo_* keys sync to the signed-in account (see lib/userSync), so web and phones share it.
      name: "karmo_formory_v1",
      version: 1,
      migrate: migrateState,
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);

function migrateState(persisted: unknown) {
  if (!persisted || typeof persisted !== "object") return persisted as typeof fresh;
  const state = persisted as {
    profile?: Record<string, unknown>;
    nutritionTarget?: unknown;
    socialSelf?: unknown;
    theme?: unknown;
    locale?: unknown;
  };
  if (!state.profile) return persisted as typeof fresh;
  const profile = state.profile;
  const goals: Record<string, Goal> = {
    reps: "health",
    stronger: "strength",
    move: "endurance",
    habit: "health",
    "fat-loss": "fat-loss",
    muscle: "muscle",
    strength: "strength",
    endurance: "endurance",
    health: "health",
    performance: "performance",
    rehab: "rehab",
  };
  const equipment: Record<string, Equipment> = {
    bodyweight: "bodyweight",
    dumbbells: "dumbbells",
    barbell: "barbell",
    gym: "gym",
    bands: "bands",
  };
  const sex = ["unspecified", "male", "female", "nonbinary"].includes(String(profile.sex))
    ? (profile.sex as Sex)
    : "unspecified";
  const fitness = ["beginner", "intermediate", "advanced"].includes(String(profile.fitness))
    ? (profile.fitness as FitnessLevel)
    : "beginner";
  return {
    ...state,
    profile: {
      name: typeof profile.name === "string" ? profile.name : "",
      sex,
      birthday: /^\d{4}-\d{2}-\d{2}$/.test(String(profile.birthday)) ? String(profile.birthday) : "",
      age: typeof profile.age === "string" ? profile.age : "",
      height: typeof profile.height === "string" ? profile.height : "",
      weight: typeof profile.weight === "string" ? profile.weight : "",
      fitness,
      goal: goals[String(profile.goal)] ?? "health",
      daysPerWeek: typeof profile.daysPerWeek === "string" ? profile.daysPerWeek : "",
      equipment: equipment[String(profile.equipment)] ?? "bodyweight",
      signIn: profile.signIn === "apple" || profile.signIn === "google" ? profile.signIn : null,
    },
    theme: state.theme === "dark" || state.theme === "system" || state.theme === "light" ? state.theme : "light",
    locale: isLocale(state.locale) ? state.locale : "en",
    nutritionTarget: readTarget(state.nutritionTarget),
    socialSelf: readSelf(state.socialSelf),
  };
}

function readSelf(value: unknown): SocialSelf | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  const id = typeof row.id === "string" ? row.id : "";
  const code = typeof row.code === "string" ? row.code : "";
  const since = typeof row.since === "string" ? row.since : "";
  if (!/^[0-9a-f-]{36}$/i.test(id) || !/^[A-Z0-9]{6}$/.test(code) || !since) return null;
  return { id, code, since };
}

function readTarget(value: unknown): NutritionTarget | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  const calories = Number(row.calories);
  const protein = Number(row.protein);
  const carbs = Number(row.carbs);
  const fat = Number(row.fat);
  if (![calories, protein, carbs, fat].every((n) => Number.isFinite(n) && n > 0)) return null;
  const weight = Number(row.weight);
  const weightUnit = row.weightUnit === "lb" || row.weightUnit === "kg" ? row.weightUnit : undefined;
  const bmr = Number(row.bmr);
  const tdee = Number(row.tdee);
  return {
    calories,
    protein,
    carbs,
    fat,
    ...(Number.isFinite(weight) && weight > 0 && weightUnit ? { weight, weightUnit } : {}),
    ...(Number.isFinite(bmr) && bmr > 0 ? { bmr: Math.round(bmr) } : {}),
    ...(Number.isFinite(tdee) && tdee > 0 ? { tdee: Math.round(tdee) } : {}),
  };
}

export function buildBodyAdvice(input: {
  sex: Sex;
  age: number;
  height: number;
  heightUnit: LengthUnit;
  weight: number;
  weightUnit: WeightUnit;
  bodyFat: number | null;
  muscle: number | null;
  goal: Goal;
  days: number;
  equipment: Equipment;
  fitness: FitnessLevel;
}): { form: string; nutrition: string; workout: string; target: NutritionTarget; bmr: number; tdee: number } {
  const kg = input.weightUnit === "kg" ? input.weight : input.weight / 2.20462;
  const cm = input.heightUnit === "cm" ? input.height : input.height * 2.54;
  const male = 10 * kg + 6.25 * cm - 5 * input.age + 5;
  const female = 10 * kg + 6.25 * cm - 5 * input.age - 161;
  const bmr = input.sex === "male" ? male : input.sex === "female" ? female : (male + female) / 2;
  const days = clamp(input.days || 3, 1, 7);
  const activity = days <= 2 ? 1.3 : days <= 4 ? 1.45 : 1.6;
  const goalFactor: Record<Goal, number> = {
    "fat-loss": 0.85,
    muscle: 1.1,
    strength: 1.05,
    endurance: 1,
    health: 1,
    performance: 1.05,
    rehab: 0.95,
  };
  const proteinPer: Record<Goal, number> = {
    "fat-loss": 1.8,
    muscle: 1.8,
    strength: 1.6,
    endurance: 1.4,
    health: 1.4,
    performance: 1.6,
    rehab: 1.4,
  };
  const bmrKcal = Math.round(bmr);
  const tdee = Math.round(bmr * activity);
  const protein = clamp(Math.round(kg * proteinPer[input.goal]), 60, 250);
  const fat = clamp(Math.round(kg * 0.8), 30, 150);
  const wanted = clamp(Math.round(tdee * goalFactor[input.goal]), 1200, 4500);
  const carbs = Math.max(0, Math.round((wanted - protein * 4 - fat * 9) / 4));
  const calories = protein * 4 + fat * 9 + carbs * 4;
  const shift: Record<Goal, number> = {
    "fat-loss": 0.95,
    muscle: 1.03,
    strength: 1.02,
    endurance: 1,
    health: 1,
    performance: 1,
    rehab: 1,
  };
  const weight = Math.round(input.weight * shift[input.goal] * 10) / 10;
  const target = { calories, protein, carbs, fat, weight, weightUnit: input.weightUnit, bmr: bmrKcal, tdee };
  const form = bodyFormLine(input);
  const gap = calories - tdee;
  const side = gap > 0 ? `+${gap} kcal surplus` : gap < 0 ? `${gap} kcal deficit` : "maintenance";
  const nutrition = `BMR ${bmrKcal} kcal. TDEE ${tdee} kcal. Eat about ${calories} kcal (${side}), with ${protein} g protein, ${carbs} g carbs, and ${fat} g fat. Target weight is ${weight} ${input.weightUnit}. Insight draws the calorie line. This is an estimate, not a prescription.`;
  const level = FITNESS_LABEL[input.fitness].split(" (")[0].toLowerCase();
  const workout = `${days} days this week, ${level}, with ${EQUIP_LABEL[input.equipment].toLowerCase()}. ${WORKOUT_LINE[input.goal]}`;
  return { form, nutrition, workout, target, bmr: bmrKcal, tdee };
}

const WORKOUT_LINE: Record<Goal, string> = {
  "fat-loss": "Keep most sessions short. Walk on easy days, and lift on the harder ones.",
  muscle: "Use the training days for a push, a pull, and legs. Keep the protein target on rest days too.",
  strength: "Put the heavy lifts first. Rest about 2 minutes on those sets.",
  endurance: "Keep one day long and easy, and one day short and strong.",
  health: "Mix a walk with a full-body session. Stay with the days you already chose.",
  performance: "Practice the skill first, then a short strength piece. Leave one day easy.",
  rehab: "Keep sessions short. Stop if pain rises. A clinician still leads rehab.",
};

function bodyFormLine(input: {
  sex: Sex;
  bodyFat: number | null;
  muscle: number | null;
  weight: number;
  weightUnit: WeightUnit;
  height: number;
  heightUnit: LengthUnit;
}) {
  const parts: string[] = [];
  if (input.bodyFat == null) {
    parts.push(
      `No body-fat number, so this does not grade your form. Weight is ${input.weight} ${input.weightUnit} and height is ${input.height} ${input.heightUnit}.`,
    );
  } else {
    const cuts = input.sex === "female" ? [22, 32] : input.sex === "male" ? [15, 24] : [18, 28];
    const band = input.bodyFat < cuts[0] ? "a lower band" : input.bodyFat <= cuts[1] ? "a middle band" : "a higher band";
    const wide =
      input.sex === "male" || input.sex === "female" ? "" : " The band is wide because sex was not set as male or female.";
    parts.push(
      `Body fat is ${input.bodyFat}%. For the sex you entered, that sits in ${band}.${wide} This describes the number. It is not a medical grade.`,
    );
  }
  if (input.muscle != null) parts.push(`Skeletal muscle is ${input.muscle} ${input.weightUnit}.`);
  parts.push("The photo is not read. This note uses the numbers you entered.");
  return parts.join(" ");
}

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

export function ageFromBirthday(iso: string, now = new Date()): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const born = new Date(year, month - 1, day);
  if (born.getFullYear() !== year || born.getMonth() !== month - 1 || born.getDate() !== day) return null;
  if (born.getTime() > now.getTime()) return null;
  let age = now.getFullYear() - year;
  const before =
    now.getMonth() < born.getMonth() || (now.getMonth() === born.getMonth() && now.getDate() < born.getDate());
  if (before) age -= 1;
  return age;
}

export function dayKey(isoOrDate: string | Date = new Date()) {
  const d = typeof isoOrDate === "string" ? new Date(isoOrDate) : isoOrDate;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function toLb(weight: number, unit: WeightUnit) {
  return unit === "lb" ? weight : weight * 2.20462;
}

export function mealBand(type: MealType, note: string): { low: number; high: number } {
  const base: Record<MealType, [number, number]> = {
    breakfast: [350, 550],
    lunch: [500, 780],
    dinner: [560, 860],
    snack: [120, 280],
  };
  let [low, high] = base[type];
  if (note.trim().length < 8) {
    low = Math.round(low * 0.8);
    high = Math.round(high * 1.25);
  }
  return { low, high };
}

export const GOAL_LABEL: Record<Goal, string> = {
  "fat-loss": "Lose weight / fat loss",
  muscle: "Build muscle / hypertrophy",
  strength: "Improve strength",
  endurance: "Improve endurance / cardio",
  health: "General fitness & health",
  performance: "Athletic performance",
  rehab: "Rehabilitation / injury recovery",
};

export const EQUIP_LABEL: Record<Equipment, string> = {
  bodyweight: "No equipment (bodyweight)",
  dumbbells: "Dumbbells / kettlebell",
  barbell: "Barbell & plates",
  gym: "Full gym access",
  bands: "Resistance bands",
};

export const SEX_LABEL: Record<Sex, string> = {
  unspecified: "Non-specified",
  male: "Male",
  female: "Female",
  nonbinary: "Non-binary",
};

export const FITNESS_LABEL: Record<FitnessLevel, string> = {
  beginner: "Beginner (<6 months)",
  intermediate: "Intermediate (6-24 months)",
  advanced: "Advanced (2+ years)",
};

export const EXERCISES = ["Bench Press", "Back Squat", "Deadlift", "Row", "Overhead Press"] as const;

export const BODY_PARTS = ["Chest", "Back", "Hip/Leg", "Shoulder", "Arm", "Core", "Cardio", "Other"] as const;

export type BodyPart = (typeof BODY_PARTS)[number];

export const EXERCISE_CATALOG: Record<BodyPart, readonly string[]> = {
  Chest: ["Bench Press", "Incline Press", "Push-up", "Chest Fly", "Machine Chest Press", "Cable Fly", "Pec Deck"],
  Back: ["Row", "Pull-up", "Lat Pulldown", "Face Pull", "Cable Row", "Seated Row", "Assisted Pull-up"],
  "Hip/Leg": ["Back Squat", "Deadlift", "Lunge", "Hip Thrust", "Leg Press", "Leg Extension", "Leg Curl", "Calf Raise"],
  Shoulder: ["Overhead Press", "Lateral Raise", "Front Raise", "Reverse Fly", "Machine Shoulder Press", "Cable Lateral Raise"],
  Arm: ["Bicep Curl", "Hammer Curl", "Tricep Dip", "Tricep Extension", "Cable Curl", "Cable Pushdown"],
  Core: ["Plank", "Crunch", "Leg Raise", "Dead Bug", "Cable Crunch", "Cable Rollout"],
  Cardio: ["Run", "Bike", "Rowing", "Jump Rope", "Elliptical", "Stair Climber"],
  Other: ["Farmer Carry", "Stretch", "Mobility", "Jump"],
};

export function isCardioExercise(name: string) {
  return (EXERCISE_CATALOG.Cardio as readonly string[]).includes(name);
}

const LIFT_MET: Record<string, number> = {
  "Bench Press": 6,
  "Incline Press": 6,
  "Push-up": 8,
  "Chest Fly": 5,
  "Machine Chest Press": 5,
  "Cable Fly": 5,
  "Pec Deck": 3.5,
  Row: 6,
  "Pull-up": 8,
  "Lat Pulldown": 5,
  "Face Pull": 3.5,
  "Cable Row": 5,
  "Seated Row": 5,
  "Assisted Pull-up": 5,
  "Back Squat": 6,
  Deadlift: 6,
  Lunge: 5,
  "Hip Thrust": 6,
  "Leg Press": 5,
  "Leg Extension": 5,
  "Leg Curl": 5,
  "Calf Raise": 3.5,
  "Overhead Press": 6,
  "Lateral Raise": 3.5,
  "Front Raise": 3.5,
  "Reverse Fly": 3.5,
  "Machine Shoulder Press": 5,
  "Cable Lateral Raise": 3.5,
  "Bicep Curl": 3.5,
  "Hammer Curl": 3.5,
  "Tricep Dip": 6,
  "Tricep Extension": 3.5,
  "Cable Curl": 3.5,
  "Cable Pushdown": 3.5,
  Plank: 3.8,
  Crunch: 3.8,
  "Leg Raise": 3.8,
  "Dead Bug": 3.8,
  "Cable Crunch": 5,
  "Cable Rollout": 5,
  "Farmer Carry": 6,
  Stretch: 2.3,
  Mobility: 2.5,
  Jump: 8,
};

function cardioMet(name: string, minutes: number, distance: number, unit?: DistanceUnit) {
  const km = unit === "mi" ? distance * 1.60934 : distance;
  const kph = minutes > 0 && km > 0 ? km / (minutes / 60) : 0;
  if (name === "Run") {
    if (kph >= 12) return 11.5;
    if (kph >= 10) return 9.8;
    if (kph >= 8) return 8.3;
    return 7.5;
  }
  if (name === "Bike") return kph >= 20 ? 8 : 6.8;
  if (name === "Rowing") return 7;
  if (name === "Jump Rope") return 11.8;
  if (name === "Elliptical") return 5;
  if (name === "Stair Climber") return 9;
  return 6;
}

export function weightKg(weight: number, unit: WeightUnit) {
  return unit === "kg" ? weight : weight / 2.20462;
}

export function sessionBurn(
  session: { exercise: string; sets: SetLine[]; distanceUnit?: DistanceUnit },
  bodyKg: number,
) {
  if (!(bodyKg > 0)) return 0;
  if (isCardioExercise(session.exercise)) {
    const minutes = session.sets.reduce((sum, set) => sum + (set.minutes ?? 0), 0);
    const distance = session.sets.reduce((sum, set) => sum + (set.distance ?? 0), 0);
    if (!(minutes > 0)) return 0;
    return Math.round(cardioMet(session.exercise, minutes, distance, session.distanceUnit) * bodyKg * (minutes / 60));
  }
  const sets = session.sets.filter((set) => set.reps > 0);
  if (!sets.length) return 0;
  const met = LIFT_MET[session.exercise] ?? 5;
  return Math.round(met * bodyKg * ((sets.length * 3) / 60));
}

export const DEMO_CUES: Record<string, [string, string]> = {
  "Bench Press": ["Keep the bar path steady over your chest.", "Set your feet before you unrack."],
  "Back Squat": ["Stay tall through the bottom of the squat.", "Let your knees track over your toes."],
  Deadlift: ["Keep the bar close on the way up.", "Brace before the bar leaves the floor."],
  Row: ["Pull toward your hip, not your neck.", "Let the shoulder move with the elbow."],
  "Overhead Press": ["Finish with the bar over your mid-foot.", "Don't lean back to make the lockout."],
};
