import { useEffect, useSyncExternalStore } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { readTechJobs } from "./techJobs";

const URL = process.env.EXPO_PUBLIC_TECH_JOBS_URL || "https://raw.githubusercontent.com/Siddiq3/Api/main/tech-jobs.json";
const CACHE_KEY = "job_tech_jobs_v1";
const TIMEOUT_MS = 10000;
const REFRESH_MS = 60 * 60 * 1000;

// status: loading until a copy is read; ready once jobs are known; offline when nothing could be read.
let state = { status: "loading", updatedOn: null, jobs: [], programs: [] };
let loadedAt = 0;
let loading = false;
const listeners = new Set();
const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const setState = (next) => {
  state = { ...state, ...next };
  listeners.forEach((listener) => listener());
};

const apply = (text) => {
  const data = readTechJobs(JSON.parse(text));
  if (data) setState({ status: "ready", ...data });
  return Boolean(data);
};

export const loadTechJobs = async () => {
  if (loading || Date.now() - loadedAt < REFRESH_MS) return;
  loading = true;
  if (state.status !== "ready") {
    setState({ status: "loading" });
    // The last good copy first, so the page also opens without internet.
    try {
      const cached = await AsyncStorage.getItem(CACHE_KEY);
      if (cached) apply(cached);
    } catch (_error) {}
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(URL, { signal: controller.signal });
    if (response.ok) {
      const text = await response.text();
      if (apply(text)) {
        loadedAt = Date.now();
        await AsyncStorage.setItem(CACHE_KEY, text);
      }
    }
  } catch (_error) {
    // Offline, or a broken file: keep the copy on the phone.
  } finally {
    clearTimeout(timer);
    loading = false;
    if (state.status === "loading") setState({ status: "offline" });
  }
};

export default function useTechJobs() {
  useEffect(() => {
    loadTechJobs();
  }, []);
  return useSyncExternalStore(subscribe, () => state);
}
