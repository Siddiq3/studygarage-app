import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Crypto from "expo-crypto";
import { audienceSlugs } from "../../utils/quizDataUrl";
import { toLocalDateKey } from "../../utils/dateKey";
import { isoWeek } from "./challengeLogic";

// LEADERBOARD OFF since 3.8.0: nothing imports this file, so the app never calls the leaderboard server.
// To turn it on: deploy leaderboard-worker (studygarage-redeem-api), set EXPO_PUBLIC_LEADERBOARD_URL in .env, and
// uncomment the "LEADERBOARD OFF" parts in StackNavigation.js, challengeStore.js, ChallengeCard.js,
// ChallengeScreen.js and ChallengePlayScreen.js.
//
// Weekly class leaderboard and "students played today", on Cloudflare Workers + D1
// (studygarage-redeem-api/leaderboard-worker). What leaves the phone: board, class, day, score, a random id made
// here, and a nickname only if the student typed one. No name, phone or email.
// EXPO_PUBLIC_LEADERBOARD_URL in .env, e.g. https://studygarage-leaderboard.<subdomain>.workers.dev/leaderboard.
// Without it the leaderboard, the nickname prompt and the played-today line stay hidden.
const API_URL = (process.env.EXPO_PUBLIC_LEADERBOARD_URL || "").trim();
const ENABLED = /^https:\/\/\S+$/.test(API_URL);
const BOARDS = ["andhra-pradesh", "telangana", "karnataka"];
const CLASSES = /^(6|7|8|9|10)thclass$/;

const DEVICE_KEY = "sg_lb_device";
const NICKNAME_KEY = "sg_lb_nickname";          // missing = never asked, "" = skipped, else the nickname
const boardKey = (a, me) => `sg_lb_board:${a.board}:${a.classSlug}:${me ? "me" : "all"}`;

// The board and class folders the server knows, or null when this class has no leaderboard.
export const leaderboardAudience = (audience) => {
  const a = audienceSlugs(audience);
  return ENABLED && BOARDS.includes(a.board) && CLASSES.test(a.classSlug) ? a : null;
};

async function deviceId() {
  const saved = await AsyncStorage.getItem(DEVICE_KEY).catch(() => null);
  if (saved) return saved;
  const id = Crypto.randomUUID().replace(/-/g, "");
  await AsyncStorage.setItem(DEVICE_KEY, id).catch(() => {});
  return id;
}

export const getNickname = () => AsyncStorage.getItem(NICKNAME_KEY).catch(() => null);
export const skipNickname = () => AsyncStorage.setItem(NICKNAME_KEY, "").catch(() => {});

async function request(method, query, body) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const qs = Object.entries(query || {}).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join("&");
    const response = await fetch(method === "GET" ? `${API_URL}?${qs}` : API_URL, {
      method,
      headers: { "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
    const data = await response.json().catch(() => null);
    return { status: response.status, data };
  } finally {
    clearTimeout(timer);
  }
}

// Sends a finished day's first score. The server keeps one score per device per day and only accepts a new day
// on its own date, so this is called right after an on-time play. Returns { me, counted } or null.
export async function reportDay(audience, day, points) {
  const a = leaderboardAudience(audience);
  if (!a) return null;
  const nickname = await getNickname();
  try {
    const body = { board: a.board, classValue: a.classSlug, day: day.date, week: isoWeek(day.date), points, deviceId: await deviceId() };
    let { data } = await request("POST", null, nickname ? { ...body, nickname } : body);
    if (data?.error === "nickname") {
      // The server refused the nickname: count the play anyway and ask for a new nickname next time.
      await AsyncStorage.removeItem(NICKNAME_KEY).catch(() => {});
      ({ data } = await request("POST", null, body));
    }
    if (data?.ok) AsyncStorage.removeItem(boardKey(a, true)).catch(() => {});
    return data?.ok ? data : null;
  } catch (_error) {
    return null;
  }
}

// Saves the nickname (already checked with nicknameProblem) and puts this week's on-time days on the board, with
// the scores the server kept from each day's own date. With no day played this week, the nickname goes with the
// next day sent. Returns { ok, me } or { ok: false, problem: "nickname" | "offline" }.
export async function joinLeaderboard(audience, nickname, results) {
  const a = leaderboardAudience(audience);
  if (!a) return { ok: false, problem: "offline" };
  const week = isoWeek(toLocalDateKey());
  const days = Object.entries(results || {})
    .filter(([date, r]) => r?.onTime && isoWeek(date) === week && date <= toLocalDateKey())
    .map(([date, r]) => ({ date, points: r.first ?? r.score ?? 0 }));
  const id = await deviceId();
  try {
    let me = null;
    for (const d of days) {
      const { data } = await request("POST", null, {
        board: a.board, classValue: a.classSlug, day: d.date, week, points: d.points, deviceId: id, nickname,
      });
      if (data?.error === "nickname") return { ok: false, problem: "nickname" };
      if (data?.me) me = data.me;
    }
    await AsyncStorage.setItem(NICKNAME_KEY, nickname);
    AsyncStorage.removeItem(boardKey(a, true)).catch(() => {});
    return { ok: true, me };
  } catch (_error) {
    return { ok: false, problem: "offline" };
  }
}

// This week's board: { week, today, playedToday, players, top: [{ rank, nickname, points, me? }], me? }.
// Kept on the phone for maxAge, so the home card doesn't ask the server on every visit. null when offline.
export async function loadBoard(audience, { withMe = false, maxAge = 10 * 60 * 1000 } = {}) {
  const a = leaderboardAudience(audience);
  if (!a) return null;
  const key = boardKey(a, withMe);
  const saved = await AsyncStorage.getItem(key)
    .then((raw) => (raw ? JSON.parse(raw) : null))
    .catch(() => null);
  if (saved && Date.now() - saved.at < maxAge) return saved.data;
  try {
    const query = { board: a.board, classValue: a.classSlug, ...(withMe ? { deviceId: await deviceId() } : {}) };
    const { data } = await request("GET", query);
    if (!data?.ok) return saved?.data || null;
    AsyncStorage.setItem(key, JSON.stringify({ at: Date.now(), data })).catch(() => {});
    return data;
  } catch (_error) {
    return saved?.data || null;
  }
}
