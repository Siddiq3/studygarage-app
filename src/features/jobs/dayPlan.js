import { useEffect, useSyncExternalStore } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { buildDayPlansUrl } from "../../utils/quizDataUrl";
import { findDayPlan, findDayPlans, readPlans, toggleDay, toggleTick } from "./dayPlanLogic";

export { findDayPlan, findDayPlans };

// Day-by-day plans live in QuizData (quizdata/careers/day-plans.json), so a plan for a new exam needs no app
// release. The last good copy is kept for offline use.
const CACHE_KEY = "job_day_plans_v1";
// A student's start date and ticks, per plan id. Kept on this phone only.
const PROGRESS_KEY = "job_day_plan_progress_v1";
const TIMEOUT_MS = 10000;

// status: loading until a copy is read; ready once plans are known; offline when nothing could be read.
let state = { status: "loading", plans: [], checked: null, progress: {}, progressReady: false };
let started = false;
const listeners = new Set();
const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const setState = (next) => {
  state = { ...state, ...next };
  listeners.forEach((listener) => listener());
};

const apply = (data) => {
  const read = readPlans(data);
  if (!read) return false;
  setState({ status: "ready", plans: read.plans, checked: read.checked });
  return true;
};

const load = async () => {
  if (started) return;
  started = true;
  if (!state.progressReady) {
    const saved = await AsyncStorage.getItem(PROGRESS_KEY).catch(() => null);
    let progress = {};
    try {
      progress = saved ? JSON.parse(saved) || {} : {};
    } catch (_error) {}
    setState({ progress, progressReady: true });
  }
  try {
    const cached = await AsyncStorage.getItem(CACHE_KEY);
    if (cached) apply(JSON.parse(cached));
  } catch (_error) {}

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(buildDayPlansUrl(), { signal: controller.signal });
    if (response.ok) {
      const text = await response.text();
      if (apply(JSON.parse(text))) await AsyncStorage.setItem(CACHE_KEY, text);
    }
  } catch (_error) {
    // Offline, or a broken file: keep the cached copy.
  } finally {
    clearTimeout(timer);
    if (state.status === "loading") setState({ status: "offline" });
    // Let a later visit try again if nothing has loaded yet.
    if (state.status === "offline") started = false;
  }
};

const EMPTY = { start: null, ticks: {} };
// Reads the latest saved copy at the moment of the change, so two quick taps never undo each other.
const updateProgress = (planId, change) => {
  const progress = { ...state.progress, [planId]: change(state.progress[planId] || EMPTY) };
  setState({ progress });
  AsyncStorage.setItem(PROGRESS_KEY, JSON.stringify(progress)).catch(() => {});
};

export default function useDayPlans() {
  useEffect(() => {
    load();
  }, []);
  return useSyncExternalStore(subscribe, () => state);
}

// Progress of one plan plus the changes a student can make. Every change is saved at once.
export function useDayPlanProgress(planId) {
  const current = useDayPlans();
  return {
    ready: current.progressReady,
    progress: (planId && current.progress[planId]) || EMPTY,
    setStart: (start) => updateProgress(planId, (progress) => ({ ...progress, start })),
    toggleTask: (dayNumber, slot) => updateProgress(planId, (progress) => toggleTick(progress, dayNumber, slot)),
    toggleWholeDay: (day) => updateProgress(planId, (progress) => toggleDay(progress, day)),
  };
}
