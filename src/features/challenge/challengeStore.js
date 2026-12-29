import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import { addCoins } from "../../wallet/walletStore";
import { buildClassFileUrl } from "../../utils/quizDataUrl";
import { toLocalDateKey } from "../../utils/dateKey";
import { coinsPerDay, dayLabel, pickChallenge } from "./challengeLogic";
// LEADERBOARD OFF: needs the Cloudflare server. To turn it on, uncomment every "LEADERBOARD OFF" part (see leaderboardApi.js).
// import { reportDay } from "./leaderboardApi";

// Daily Challenge storage. Files are kept on the phone so the challenge opens offline; a copy older than
// REFRESH_MS is shown at once and refreshed for next time. Results and the reminder choice are per challenge id.
const REFRESH_MS = 3 * 60 * 60 * 1000;
const REMINDER_PREFIX = "challenge:";
const CHANNEL = "daily-challenge";
const REMINDER_HOUR = 19;

const cacheKey = (audience, path) => `sg_challenge_file:${audience.stateBoard}:${audience.classValue}:${path}`;
const resultsKey = (id) => `sg_challenge_results:${id}`;
const reminderKey = (id) => `sg_challenge_reminder:${id}`;

async function download(audience, path) {
  const response = await fetch(buildClassFileUrl(audience, path), { cache: "no-store" });
  // 404 = this class has no challenge: remembered like a file, so the home screen doesn't ask on every visit.
  if (!response.ok && response.status !== 404) throw new Error(`challenge ${path}: ${response.status}`);
  const data = response.ok ? await response.json() : null;
  AsyncStorage.setItem(cacheKey(audience, path), JSON.stringify({ at: Date.now(), data })).catch(() => {});
  return data;
}

// Rejects only when there is no copy on the phone and the download fails.
async function loadFile(audience, path, maxAge = REFRESH_MS) {
  const saved = await AsyncStorage.getItem(cacheKey(audience, path))
    .then((raw) => (raw ? JSON.parse(raw) : null))
    .catch(() => null);
  if (!saved) return download(audience, path);
  if (Date.now() - saved.at > maxAge) download(audience, path).catch(() => {});
  return saved.data;
}

// The class's current challenge, or null when it has none (no file, a file the app cannot use, or all over).
// challenge.json may chain the next one with "next", so FA-3 hands over to SSC 2027 on its own.
export async function loadChallenge(audience) {
  try {
    const file = await loadFile(audience, "challenge.json");
    return pickChallenge(file, toLocalDateKey());
  } catch (_error) {
    return null;
  }
}

export const loadDay = (audience, config, day) => loadFile(audience, `${config.folder}/${day.file}`, 24 * 60 * 60 * 1000);

export const loadResults = (id) =>
  AsyncStorage.getItem(resultsKey(id))
    .then((raw) => (raw ? JSON.parse(raw) : {}))
    .catch(() => ({}));

// Today's date by the internet's clock (the Date header of GitHub's reply), so changing the phone's date
// cannot earn coins or streak days. null when offline.
async function trustedToday(audience) {
  try {
    const response = await fetch(buildClassFileUrl(audience, "challenge.json"), { method: "HEAD", cache: "no-store" });
    const header = response.headers.get("date");
    return header ? toLocalDateKey(new Date(header)) : null;
  } catch (_error) {
    return null;
  }
}

// Saves a finished day and pays its coins when it is the first play of a day on its own date, and sends that
// day's first score to the class leaderboard and "played today" count.
// Returns { results, coins, onTime, problem: null | "offline" | "timeWrong", board: null | { me, counted } }.
export async function saveResult(audience, config, day, score, total, subjects = {}) {
  const results = await loadResults(config.id);
  const before = results[day.date];
  const localToday = toLocalDateKey();
  let onTime = false;
  let problem = null;
  if (day.date === localToday && !before?.onTime) {
    const trusted = await trustedToday(audience);
    if (!trusted) problem = "offline";
    else if (trusted !== day.date) problem = "timeWrong";
    else onTime = true;
  }
  const next = {
    ...results,
    [day.date]: {
      score: before ? Math.max(before.score, score) : score,
      total,
      first: before ? before.first : score,
      onTime: before?.onTime || onTime,
      subjects: before ? before.subjects : subjects,     // the first play shows how well a subject is known
    },
  };
  await AsyncStorage.setItem(resultsKey(config.id), JSON.stringify(next)).catch(() => {});

  let coins = 0;
  const amount = coinsPerDay(config);
  if (onTime && amount > 0) {
    // Fixed event id: a day can never pay twice.
    const paid = await addCoins({
      eventId: `challenge:${config.id}:${day.date}`,
      amount,
      source: "daily_challenge",
      meta: { title: config.title || "Daily Challenge" },
    }).catch(() => null);
    if (paid?.applied) coins = amount;
  }
  // Only a play that just became on time is sent; the server keeps one score per device per day anyway.
  // LEADERBOARD OFF
  // const board = onTime && !before?.onTime ? await reportDay(audience, day, next[day.date].first).catch(() => null) : null;
  const board = null;
  syncReminders(config, next).catch(() => {});
  return { results: next, coins, onTime, problem, board };
}

// Reminders -----------------------------------------------------------------------------------------------

export const reminderOn = (id) => AsyncStorage.getItem(reminderKey(id)).then((v) => v === "1").catch(() => false);

export async function setReminder(config, results, on) {
  if (on) {
    const current = await Notifications.getPermissionsAsync();
    const granted = current.status === "granted" || (await Notifications.requestPermissionsAsync()).status === "granted";
    if (!granted) return false;
  }
  await AsyncStorage.setItem(reminderKey(config.id), on ? "1" : "0");
  await syncReminders(config, results);
  return on;
}

// Rebuilds from scratch: one 7 pm reminder for every day still to play, none when the reminder is off.
export async function syncReminders(config, results) {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    scheduled
      .filter((item) => item.identifier.startsWith(REMINDER_PREFIX))
      .map((item) => Notifications.cancelScheduledNotificationAsync(item.identifier))
  );
  if (!(await reminderOn(config.id))) return;
  if ((await Notifications.getPermissionsAsync()).status !== "granted") return;
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: "Daily challenge",
      importance: Notifications.AndroidImportance.HIGH,
    });
  }
  const now = Date.now();
  for (const [i, day] of config.days.entries()) {
    if (results?.[day.date]) continue;
    const at = new Date(`${day.date}T${String(REMINDER_HOUR).padStart(2, "0")}:00:00`);
    if (at.getTime() <= now) continue;
    await Notifications.scheduleNotificationAsync({
      identifier: `${REMINDER_PREFIX}${config.id}:${day.date}`,
      content: {
        title: `🔥 ${config.title || "Daily Challenge"} · Day ${i + 1}`,
        body: `${dayLabel(day.date)}: today's questions are ready. 5 minutes, keep your streak!`,
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId: CHANNEL },
    });
  }
}
