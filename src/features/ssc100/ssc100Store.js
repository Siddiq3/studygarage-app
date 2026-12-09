import AsyncStorage from "@react-native-async-storage/async-storage";
import { addCoins } from "../../wallet/walletStore";
import { buildSsc100Url } from "../../utils/quizDataUrl";
import { rewardsFor } from "./ssc100Plan";

// Plan and question files come from GitHub (quizdata/ssc100) and are kept on the phone: the plan opens
// offline and on slow networks. A copy older than REFRESH_MS is shown at once and refreshed for next time.
const REFRESH_MS = 12 * 60 * 60 * 1000;
const fileKey = (name) => `ssc100_file_${name}`;
const LEVEL_KEY = "ssc100_level";
const PROGRESS_KEY = "ssc100_progress";

const download = async (name) => {
  const response = await fetch(buildSsc100Url(name));
  if (!response.ok) throw new Error(`ssc100 ${name}: ${response.status}`);
  const data = await response.json();
  AsyncStorage.setItem(fileKey(name), JSON.stringify({ at: Date.now(), data })).catch(() => {});
  return data;
};

// Rejects only when there is no copy on the phone and the download fails.
export async function loadFile(name) {
  const saved = await AsyncStorage.getItem(fileKey(name)).then((raw) => (raw ? JSON.parse(raw) : null)).catch(() => null);
  if (!saved) return download(name);
  if (Date.now() - saved.at > REFRESH_MS) download(name).catch(() => {});
  return saved.data;
}

export const loadPlan = () => loadFile("plan.json");
export const loadBank = (subject) => loadFile(`${subject}.json`);

// Level "1" (Rising Star) or "2" (Shining Star); null until the student picks one.
export const loadLevel = () => AsyncStorage.getItem(LEVEL_KEY).catch(() => null);
export const saveLevel = (level) => AsyncStorage.setItem(LEVEL_KEY, String(level)).catch(() => {});

export const loadProgress = () =>
  AsyncStorage.getItem(PROGRESS_KEY)
    .then((raw) => (raw ? JSON.parse(raw) : {}))
    .catch(() => ({}));

// Ticks one step ("revise" | "practise" | "done") of `date`. Marking done pays the day's coins through the
// app wallet (fixed event ids, so a second tap never pays twice). Returns the new progress and coins paid.
export async function tick(plan, level, date, today, step) {
  const progress = await loadProgress();
  const entry = { ...progress[date], [step]: true };
  if (step === "done") entry.onTime = date === today;
  const next = { ...progress, [date]: entry };
  await AsyncStorage.setItem(PROGRESS_KEY, JSON.stringify(next));
  let coins = 0;
  if (step === "done") {
    for (const reward of rewardsFor(plan, next, level, date, today)) {
      const result = await addCoins({ eventId: reward.eventId, amount: reward.amount, source: "ssc100_plan", meta: { title: reward.title } }).catch(() => null);
      if (result?.applied) coins += reward.amount;
    }
  }
  return { progress: next, coins };
}
