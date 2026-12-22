import AsyncStorage from "@react-native-async-storage/async-storage";
import { addCoins } from "../../wallet/walletStore";
import { buildSsc100Url } from "../../utils/quizDataUrl";
import { dayComplete, rewardsFor } from "./ssc100Plan";
import { toLocalDateKey } from "../../utils/dateKey";

// One store per plan folder on GitHub: "ssc100" (SSC 2027) or "inter27" (Jr Inter 2027). Each keeps its own
// files, level/group and progress on the phone. The SSC keys are the original ones, so saved progress stays.
//
// Plan and question files are kept on the phone: the plan opens offline and on slow networks. A copy older
// than REFRESH_MS is shown at once and refreshed for next time.
const REFRESH_MS = 12 * 60 * 60 * 1000;
const stores = {};

export function storeFor(kind = "ssc100") {
  if (stores[kind]) return stores[kind];
  const prefix = kind === "ssc100" ? "ssc100" : `plan_${kind}`;
  const fileKey = (name) => `${prefix}_file_${name}`;
  const LEVEL_KEY = `${prefix}_level`;
  const PROGRESS_KEY = `${prefix}_progress`;
  const url = (name) => buildSsc100Url(name, kind);

  const download = async (name) => {
    const response = await fetch(url(name));
    if (!response.ok) throw new Error(`${kind} ${name}: ${response.status}`);
    const data = await response.json();
    AsyncStorage.setItem(fileKey(name), JSON.stringify({ at: Date.now(), data })).catch(() => {});
    return data;
  };

  // Rejects only when there is no copy on the phone and the download fails.
  async function loadFile(name) {
    const saved = await AsyncStorage.getItem(fileKey(name)).then((raw) => (raw ? JSON.parse(raw) : null)).catch(() => null);
    if (!saved) return download(name);
    if (Date.now() - saved.at > REFRESH_MS) download(name).catch(() => {});
    return saved.data;
  }

  const readProgress = () =>
    AsyncStorage.getItem(PROGRESS_KEY)
      .then((raw) => (raw ? JSON.parse(raw) : {}))
      .catch(() => ({}));
  const saveProgress = (progress) => AsyncStorage.setItem(PROGRESS_KEY, JSON.stringify(progress)).catch(() => {});

  // The study timer saves while the student ticks questions, and the day page reads as soon as a subject page
  // closes: reads and writes run one after another so none is lost and nothing stale is shown.
  let queue = Promise.resolve();
  const serial = (fn) => (...args) => {
    const run = queue.then(() => fn(...args));
    queue = run.catch(() => {});
    return run;
  };

  // Today's date by the internet's clock (the Date header of the plan's own server), so changing the phone's
  // date cannot unlock coins or streak days for other days. null when offline.
  async function trustedToday() {
    try {
      const response = await fetch(url("plan.json"), { method: "HEAD", cache: "no-store" });
      const header = response.headers.get("date");
      return header ? toLocalDateKey(new Date(header)) : null;
    } catch (_error) {
      return null;
    }
  }

  // Confirms a finished day was done on its own date and pays its coins (plans with coins only). Safe to call
  // again later (e.g. when back online the same day): wallet event ids are fixed, so nothing is paid twice.
  // Returns { coins, problem: null | "offline" | "timeWrong" }.
  const claim = async (plan, level, date, today) => {
    const progress = await readProgress();
    const entry = progress[date];
    if (!entry?.done || date !== today) return { coins: 0, problem: null, progress };
    let next = progress;
    if (!entry.onTime) {
      const trusted = await trustedToday();
      if (!trusted) return { coins: 0, problem: "offline", progress };
      if (trusted !== today) return { coins: 0, problem: "timeWrong", progress };
      next = { ...progress, [date]: { ...entry, onTime: true } };
      await saveProgress(next);
    }
    let coins = 0;
    for (const reward of rewardsFor(plan, next, level, date, today)) {
      const result = await addCoins({ eventId: reward.eventId, amount: reward.amount, source: `${kind}_plan`, meta: { title: reward.title } }).catch(() => null);
      if (result?.applied) coins += reward.amount;
    }
    return { coins, problem: null, progress: next };
  };

  stores[kind] = {
    kind,
    loadFile,
    loadPlan: () => loadFile("plan.json"),
    loadBank: (subject) => loadFile(`${subject}.json`),
    // SSC: level "1" (Rising Star) or "2" (Shining Star). Inter: group "mpc" or "bipc". null until picked.
    loadLevel: () => AsyncStorage.getItem(LEVEL_KEY).catch(() => null),
    saveLevel: (level) => AsyncStorage.setItem(LEVEL_KEY, String(level)).catch(() => {}),
    loadProgress: serial(readProgress),
    // Merges `patch` into one subject of one day (key from topicKey), e.g. { seconds: 140 } or { revised: true }.
    saveSubject: serial(async (date, key, patch) => {
      const progress = await readProgress();
      const entry = progress[date] || {};
      const subjects = { ...entry.subjects, [key]: { ...entry.subjects?.[key], ...patch } };
      const next = { ...progress, [date]: { ...entry, subjects } };
      await saveProgress(next);
      return next;
    }),
    claimDay: serial(claim),
    // Marks a subject finished; when it was the day's last one, the day is done and its coins are claimed.
    finishSubject: serial(async (plan, level, date, key, today) => {
      let progress = await readProgress();
      const entry = progress[date] || {};
      progress = { ...progress, [date]: { ...entry, subjects: { ...entry.subjects, [key]: { ...entry.subjects?.[key], done: true } } } };
      await saveProgress(progress);
      const day = plan.days.find((d) => d.date === date);
      if (!dayComplete(day, level, progress[date])) return { coins: 0, problem: null, progress, dayDone: false };
      progress = { ...progress, [date]: { ...progress[date], done: true } };
      await saveProgress(progress);
      return { ...(await claim(plan, level, date, today)), dayDone: true };
    }),
  };
  return stores[kind];
}

// The SSC plan's store, for the blueprint and model-paper screens that read files from the same folder.
export const { loadFile } = storeFor("ssc100");
