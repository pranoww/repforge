"use server";

// Data layer: the only way pages read or change workout data. UI code just calls these.
// Every function returns { data } on success or { error } (a user-facing message). Weights are kg, dates "YYYY-MM-DD".
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { api } from "@/lib/api";
import { getRequestToday } from "@/lib/today";

// FastAPI's string `detail`, else the fallback message.
const errorDetail = (data, fallback) => (typeof data?.detail === "string" && data.detail) || fallback;

async function call(path, options, fallback = "Something went wrong. Please try again.") {
  const { ok, status, data } = await api(path, options);
  if (status === 401) redirect("/auth/sign-in");
  if (!ok) return { error: errorDetail(data, fallback) };
  if (options?.method && options.method !== "GET") revalidatePath("/", "layout");
  return { data };
}

const qs = (params) => {
  const s = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== ""));
  return s.size ? `?${s}` : "";
};

const isPositiveIntId = (id) => /^\d+$/.test(String(id ?? "")) && Number(id) > 0;
const NOT_FOUND = { error: "Not found" };

// ---- Body parts (main categories) ----
// [{ id, name, description, sort_order, exercise_count }]
export async function listBodyParts() {
  return call("/main-categories");
}
export async function createBodyPart({ name, description }) {
  return call("/main-categories", { method: "POST", body: { name, description } });
}
export async function updateBodyPart(id, { name, description, sort_order }) {
  if (!isPositiveIntId(id)) return NOT_FOUND;
  return call(`/main-categories/${id}`, { method: "PATCH", body: { name, description, sort_order } });
}
// { result: "deleted" | "archived" }: archived when it has exercises, so history is kept.
export async function deleteBodyPart(id) {
  if (!isPositiveIntId(id)) return NOT_FOUND;
  return call(`/main-categories/${id}`, { method: "DELETE" });
}

// ---- Exercises ----
// All active exercises, most recently used first: [{ id, name, main_category_id, main_category_name, last_performed_on }]
export async function listExercises() {
  return call("/exercises");
}
// { id, name, description, main_category: { id, name },
//   history: [{ workout_id, performed_on, sets: [{ set_number, set_type, weight_kg, reps }] }] }  (newest first, max 20)
export async function getExercise(id) {
  if (!isPositiveIntId(id)) return NOT_FOUND;
  return call(`/exercises/${id}`);
}
export async function createExercise({ main_category_id, name, description }) {
  return call("/exercises", { method: "POST", body: { main_category_id, name, description } });
}
export async function updateExercise(id, { name, description, main_category_id }) {
  if (!isPositiveIntId(id)) return NOT_FOUND;
  return call(`/exercises/${id}`, { method: "PATCH", body: { name, description, main_category_id } });
}
// Several at once (onboarding's starter exercises): one server action and one page refresh instead of one per exercise.
// items: [{ main_category_id, name }]. Returns { data: [created exercise] } in the same order, or { error } (others
// in the list may still have been created; listExercises() shows them).
export async function createExercises(items) {
  if (!Array.isArray(items) || items.length === 0 || items.length > 60) return { error: "Pick between 1 and 60 exercises." };
  const results = await Promise.all(
    items.map(({ main_category_id, name }) => api("/exercises", { method: "POST", body: { main_category_id, name } })),
  );
  if (results.some((r) => r.status === 401)) redirect("/auth/sign-in");
  revalidatePath("/", "layout");
  const failed = results.find((r) => !r.ok);
  if (failed) {
    return { error: errorDetail(failed.data, "Could not add your exercises. Please try again.") };
  }
  return { data: results.map((r) => r.data) };
}
// { result: "deleted" | "archived" }: archived when it has workout history.
export async function deleteExercise(id) {
  if (!isPositiveIntId(id)) return NOT_FOUND;
  return call(`/exercises/${id}`, { method: "DELETE" });
}

// ---- Workouts ----
// [{ id, performed_on, started_at, ended_at, notes, split_day_id,
//    exercises: [{ name, main_category_name, set_count, best_set: { weight_kg, reps } | null }] }]  (newest first)
export async function listWorkouts({ from, to, main_category_id, q } = {}) {
  return call(`/workouts${qs({ from, to, main_category_id, q })}`);
}
// { id, performed_on, started_at, ended_at, notes, split_day_id,
//   exercises: [{ workout_exercise_id, exercise_id, name, main_category_name, position,
//                 sets: [{ set_number, set_type, weight_kg, reps }],
//                 previous: { performed_on, sets: [...] } | null }] }   previous = last time before this workout
export async function getWorkout(id) {
  if (!isPositiveIntId(id)) return NOT_FOUND;
  return call(`/workouts/${id}`);
}
// performed_on: the user's local date. Optional: copyFromWorkoutId (that past workout's exercises) or splitDayId
// (that split day's exercises, in order). An unfinished workout on the same date is returned instead. Returns { id }.
export async function startWorkout({ performed_on, copyFromWorkoutId, splitDayId } = {}) {
  if (copyFromWorkoutId != null && !isPositiveIntId(copyFromWorkoutId)) return NOT_FOUND;
  if (splitDayId != null && !isPositiveIntId(splitDayId)) return NOT_FOUND;
  return call("/workouts", {
    method: "POST",
    body: {
      performed_on,
      ...(copyFromWorkoutId != null ? { copy_from_workout_id: copyFromWorkoutId } : {}),
      ...(splitDayId != null ? { split_day_id: splitDayId } : {}),
    },
  });
}
export async function updateWorkout(id, { performed_on, notes }) {
  if (!isPositiveIntId(id)) return NOT_FOUND;
  return call(`/workouts/${id}`, { method: "PATCH", body: { performed_on, notes } });
}
export async function finishWorkout(id) {
  if (!isPositiveIntId(id)) return NOT_FOUND;
  return call(`/workouts/${id}`, { method: "PATCH", body: { finished: true } });
}
export async function deleteWorkout(id) {
  if (!isPositiveIntId(id)) return NOT_FOUND;
  return call(`/workouts/${id}`, { method: "DELETE" });
}
// Returns one item shaped like getWorkout().exercises[n] (sets empty, previous filled in for pre-fill).
export async function addExerciseToWorkout(workoutId, exerciseId) {
  if (!isPositiveIntId(workoutId) || !isPositiveIntId(exerciseId)) return NOT_FOUND;
  return call(`/workouts/${workoutId}/exercises`, { method: "POST", body: { exercise_id: exerciseId } });
}
export async function removeExerciseFromWorkout(workoutExerciseId) {
  if (!isPositiveIntId(workoutExerciseId)) return NOT_FOUND;
  return call(`/workout-exercises/${workoutExerciseId}`, { method: "DELETE" });
}
// Replaces all sets of one exercise in a workout. sets: [{ set_type: "warmup"|"working"|"drop"|"failure", weight_kg, reps }]
// Set numbers follow array order. Returns the saved sets.
export async function saveSets(workoutExerciseId, sets) {
  if (!isPositiveIntId(workoutExerciseId)) return NOT_FOUND;
  return call(`/workout-exercises/${workoutExerciseId}/sets`, { method: "PUT", body: { sets } });
}

// ---- Phase 3: body measurements, progress, records, dashboard ----
// Oldest first: [{ id, measured_on, weight_kg, body_fat_pct, waist_cm, chest_cm, arm_cm, thigh_cm, hip_cm, neck_cm, notes, weight_avg_7d }]
export async function listMeasurements({ from, to } = {}) {
  return call(`/measurements${qs({ from, to })}`);
}
// Creates or replaces the entry for that day (send every value to keep). At least one measurement is required.
export async function saveMeasurement(measurement) {
  return call("/measurements", { method: "PUT", body: measurement });
}
export async function deleteMeasurement(id) {
  if (!isPositiveIntId(id)) return NOT_FOUND;
  return call(`/measurements/${id}`, { method: "DELETE" });
}
// { sessions: [{ performed_on, workout_id, max_weight_kg, max_reps, e1rm_kg, volume_kg, set_count }] (oldest first),
//   summary: { sessions, last_performed_on, max_weight_kg, max_reps, best_e1rm_kg, total_volume_kg, best_set: { weight_kg, reps, performed_on } | null },
//   records: [record] }   e1rm = estimated one-rep max. Warm-up sets never count.
export async function getExerciseProgress(id, { from, to } = {}) {
  if (!isPositiveIntId(id)) return NOT_FOUND;
  return call(`/exercises/${id}/progress${qs({ from, to })}`);
}
// Newest first: [{ exercise_id, exercise_name, workout_id, workout_exercise_id, performed_on,
//   kinds: ["weight"|"reps"|"e1rm"|"volume"], max_weight_kg, max_reps, e1rm_kg, volume_kg }]. workoutId = only that workout's records.
export async function listRecords({ limit, workoutId } = {}) {
  return call(`/records${qs({ limit, workout_id: workoutId })}`);
}
// { body: { name, fitness_goal, height_cm, current_weight_kg, weight_30d_ago_kg, current_body_fat_pct },
//   totals: { exercises, workouts, workouts_this_week, week_streak },
//   weekly_sets: [{ main_category_id, name, sets }], recent_workouts: [{ id, performed_on, ended_at, exercise_count, set_count }],
//   recent_records: [record] }   today = the user's local date.
export async function getDashboard({ today } = {}) {
  return call(`/dashboard${qs({ today })}`);
}
// GET /analytics?weeks=12&today=YYYY-MM-DD  (weeks 4-52, Monday-start weeks, empty weeks included as zeros)
// { weeks, from, to,
//   weekly: [{ week_start, workouts, sets, volume_kg }],              oldest first; warm-ups excluded
//   by_body_part: [{ main_category_id, name, sets, volume_kg }],      most sets first
//   top_exercises: [{ exercise_id, name, sessions, series: [{ performed_on, e1rm_kg }], first_e1rm_kg, last_e1rm_kg, change_pct }] }  up to 5
export async function getAnalytics({ weeks, today } = {}) {
  return call(`/analytics${qs({ weeks, today })}`);
}
// GET /main-categories/{id}/progress?weeks=12&today=YYYY-MM-DD
// { body_part: { id, name }, from, to,
//   weekly: [{ week_start, sets, volume_kg }],                        oldest first, empty weeks = 0, warm-ups excluded
//   exercises: [{ exercise_id, name, sessions, last_performed_on, best_e1rm_kg, series: [{ performed_on, e1rm_kg }] }],
//   recent: [{ workout_id, performed_on, exercise_id, exercise_name, set_count, max_weight_kg, e1rm_kg }],   newest first, max 10
//   totals: { sets, volume_kg } }
export async function getBodyPartProgress(id, { weeks, today } = {}) {
  if (!isPositiveIntId(id)) return NOT_FOUND;
  return call(`/main-categories/${id}/progress${qs({ weeks, today })}`);
}

// ---- Profile ----
// { name, height_cm, fitness_goal, date_of_birth, gender, weight_kg }   weight_kg = latest weigh-in.
// data is null before onboarding (no profile yet).
export async function getProfile() {
  const { ok, status, data } = await api("/profile");
  if (status === 401) redirect("/auth/sign-in");
  if (status === 404) return { data: null };
  if (!ok) return { error: "Could not load your profile. Please try again." };
  return { data };
}
// body: { name, height_cm, fitness_goal, date_of_birth, gender, weight_kg? }. weight_kg only on first-run onboarding:
// it records the first weigh-in (on the user's local date) and the first save also creates the default body parts.
export async function saveProfile(body) {
  const { today } = await getRequestToday();
  return call("/profile", { method: "PUT", body: { ...body, today } });
}

// ---- Workout split ----
// { preset: "ppl"|"bro"|"upper_lower"|"full_body"|"custom",
//   days: [{ id, name, body_part_ids: [id], exercise_ids: [id] }] }   days in training order; or null when none.
export async function getSplit() {
  return call("/split");
}
// Replaces the whole split (same shape). A day id may be a temporary string for a new day. Returns the saved split.
export async function saveSplit(split) {
  return call("/split", { method: "PUT", body: split }, "Could not save your split. Please try again.");
}
