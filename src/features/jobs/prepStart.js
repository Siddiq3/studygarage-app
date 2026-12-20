import { useEffect, useSyncExternalStore } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { buildPrepStartUrl } from "../../utils/quizDataUrl";

// "Where to start" plans live in QuizData (quizdata/careers/prep-start.json), so they change without an app release.
// The last good copy is kept for offline use. Anything invalid is dropped on its own, so one typo cannot break the rest.
const SCHEMA = 1;
const CACHE_KEY = "job_prep_start_v1";
const TIMEOUT_MS = 10000;

const isText = (value) => typeof value === "string" && value.trim().length > 0;
const isTextList = (value) => Array.isArray(value) && value.length > 0 && value.every(isText);
// Opened from the app, so only https links are allowed.
const isSafeLink = (url) => /^https:\/\/[^\s]+$/.test(url || "");

const isValidPlan = (plan) =>
  isText(plan?.jobId) &&
  isText(plan?.name) &&
  isText(plan?.level) &&
  isText(plan?.intro) &&
  isText(plan?.tip) &&
  isTextList(plan?.firstSteps) &&
  Array.isArray(plan?.pattern) &&
  plan.pattern.length > 0 &&
  plan.pattern.every((stage) => isText(stage?.stage) && isTextList(stage?.rows)) &&
  Array.isArray(plan?.weeks) &&
  plan.weeks.every((week) => Number.isInteger(week?.week) && isText(week?.focus) && isTextList(week?.daily) && Array.isArray(week?.quiz)) &&
  Array.isArray(plan?.resources) &&
  plan.resources.every((item) => isText(item?.name) && isText(item?.what) && isSafeLink(item?.url)) &&
  isText(plan?.source?.label) &&
  isText(plan?.source?.note) &&
  (plan.source.url == null || isSafeLink(plan.source.url));

// status: loading until a copy is read; ready once plans are known; offline when nothing could be read.
let state = { status: "loading", plans: [], checked: null };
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

const isValidLink = (item) => isText(item?.name) && isText(item?.what) && isSafeLink(item?.url);

// previousPapers is optional: links to papers the exam bodies or government platforms publish. Bad links are dropped.
const cleanPlan = (plan) => ({ ...plan, previousPapers: Array.isArray(plan.previousPapers) ? plan.previousPapers.filter(isValidLink) : [] });

export const applyPrepData = (data) => {
  if (data?.schema !== SCHEMA || !Array.isArray(data.plans)) return false;
  setState({ status: "ready", plans: data.plans.filter(isValidPlan).map(cleanPlan), checked: isText(data.checked) ? data.checked : null });
  return true;
};

const loadPrepPlans = async () => {
  if (started) return;
  started = true;
  try {
    const cached = await AsyncStorage.getItem(CACHE_KEY);
    if (cached) applyPrepData(JSON.parse(cached));
  } catch (_error) {}

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(buildPrepStartUrl(), { signal: controller.signal });
    if (response.ok) {
      const text = await response.text();
      if (applyPrepData(JSON.parse(text))) await AsyncStorage.setItem(CACHE_KEY, text);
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

export default function usePrepPlans() {
  useEffect(() => {
    loadPrepPlans();
  }, []);
  return useSyncExternalStore(subscribe, () => state);
}

export const findPrepPlan = (plans, jobId) => plans.find((plan) => plan.jobId === jobId);
