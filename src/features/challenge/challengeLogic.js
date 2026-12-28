// Daily Challenge (FA-3 now, any exam later): which day is open, streak, countdown. No React, no storage,
// so `node src/features/challenge/challengeLogic.check.mjs` can test it.
//
// Data, one file per class on GitHub (made by ssc-materials/tools/fa3_challenge.py):
//   quizdata/<board>/<N>thclass/challenge.json
//     { id, title, examName, examDate, folder, coinsPerDay, days: [{ date: "2026-12-28", file: "day-1.json" }] }
//   quizdata/<board>/<N>thclass/<folder>/<file>   { results: [{ question, correct_answer, incorrect_answers }] }
// Results on the phone, by day date: { "2026-12-28": { score, total, onTime } }.

export const MAX_COINS_PER_DAY = 50;

export const addDays = (key, n) => {
  const d = new Date(`${key}T12:00:00`);
  d.setDate(d.getDate() + n);
  const p = (v) => String(v).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const dayLabel = (key) => {
  const d = new Date(`${key}T12:00:00`);
  return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;
};

export const daysBetween = (from, to) =>
  Math.round((new Date(`${to}T12:00:00`) - new Date(`${from}T12:00:00`)) / 86400000);

// A usable file: at least one day, dates in order. Anything else hides the challenge.
export const isValidConfig = (c) =>
  !!c && typeof c.id === "string" && typeof c.folder === "string" && Array.isArray(c.days) && c.days.length > 0 &&
  c.days.every((d, i) => /^\d{4}-\d{2}-\d{2}$/.test(d?.date || "") && d.file && (i === 0 || c.days[i - 1].date < d.date));

// Shown from the first day until the last day and the exam day have both passed.
export const isActive = (c, today) => {
  const last = c.days[c.days.length - 1].date;
  return today <= (c.examDate && c.examDate > last ? c.examDate : last);
};

// challenge.json can chain the next challenge with "next" (FA-3, then SSC 2027), so the class moves on by itself
// with no app update. The first usable one that isn't over yet is shown; null when there is none.
export const pickChallenge = (file, today) => {
  for (let c = file, hops = 0; c && hops < 5; c = c.next, hops += 1) {
    if (isValidConfig(c) && isActive(c, today)) return c;
  }
  return null;
};

// "done" (played on any day), "today", "missed" (past, not played: open for practice), "locked" (future).
export const dayState = (day, results, today) => {
  if (results?.[day.date]) return "done";
  if (day.date === today) return "today";
  return day.date < today ? "missed" : "locked";
};

// Days in a row finished on their own date, counting back from today, or from yesterday if today is still open.
export const streakOf = (c, results, today) => {
  const onTime = (date) => results?.[date]?.onTime === true;
  const dates = new Set(c.days.map((d) => d.date));
  let day = onTime(today) ? today : addDays(today, -1);
  let n = 0;
  while (dates.has(day) && onTime(day)) {
    n += 1;
    day = addDays(day, -1);
  }
  return n;
};

export const coinsPerDay = (c) => Math.max(0, Math.min(MAX_COINS_PER_DAY, Math.round(Number(c?.coinsPerDay) || 0)));

// What the home card and the challenge page say about today.
export const summary = (c, results, today) => {
  const index = c.days.findIndex((d) => d.date === today);
  const done = c.days.filter((d) => results?.[d.date]).length;
  const next = c.days.find((d) => d.date > today);
  return {
    index,                                     // -1 when today has no set
    dayNumber: index + 1,
    todayDone: index >= 0 && !!results?.[today],
    todayResult: index >= 0 ? results?.[today] || null : null,
    done,
    total: c.days.length,
    streak: streakOf(c, results, today),
    toExam: c.examDate ? daysBetween(today, c.examDate) : null,
    nextDate: next?.date || null,
    beforeStart: today < c.days[0].date,
  };
};

// Subject tag written into the question by the generator: "[Maths] 3/5 as a percentage is" → ["Maths", "3/5 ..."].
export const splitSubject = (question) => {
  const m = /^\[([^\]]{1,30})\]\s*/.exec(String(question || ""));
  return m ? [m[1], question.slice(m[0].length)] : ["", String(question || "")];
};

// Usable questions with options shuffled once, so a re-render never moves them.
export const prepareQuestions = (rows, random = Math.random) =>
  (Array.isArray(rows) ? rows : [])
    .filter((q) => q?.question && q?.correct_answer && Array.isArray(q?.incorrect_answers))
    .map((q) => {
      const options = [...new Set([q.correct_answer, ...q.incorrect_answers])];
      for (let i = options.length - 1; i > 0; i -= 1) {
        const j = Math.floor(random() * (i + 1));
        [options[i], options[j]] = [options[j], options[i]];
      }
      const [subject, text] = splitSubject(q.question);
      return { subject, text, answer: q.correct_answer, options };
    })
    .filter((q) => q.options.length >= 2);

// Per-subject score over every day's first play, best first: [{ subject, right, total, percent }].
export const subjectStats = (results) => {
  const sum = {};
  for (const r of Object.values(results || {})) {
    for (const [subject, [right, total]] of Object.entries(r?.subjects || {})) {
      const s = (sum[subject] ||= { subject, right: 0, total: 0 });
      s.right += right;
      s.total += total;
    }
  }
  return Object.values(sum)
    .filter((s) => s.total > 0)
    .map((s) => ({ ...s, percent: Math.round((s.right / s.total) * 100) }))
    .sort((a, b) => b.percent - a.percent || b.total - a.total);
};

// { Maths: [right, total] } for one play.
export const tally = (answers) => {
  const out = {};
  for (const { subject, right } of answers) {
    const key = subject || "Other";
    const t = (out[key] ||= [0, 0]);
    t[0] += right ? 1 : 0;
    t[1] += 1;
  }
  return out;
};

// Longest run of challenge days in a row, each finished on its own date.
export const bestStreak = (c, results) => {
  let best = 0;
  let run = 0;
  let previous = null;
  for (const { date } of c.days) {
    const onTime = results?.[date]?.onTime === true;
    run = onTime ? (previous && addDays(previous, 1) === date ? run + 1 : 1) : 0;
    previous = onTime ? date : null;
    best = Math.max(best, run);
  }
  return best;
};

// Badges live on the phone and are worked out from the results, so they can't be lost or double-counted.
// A streak badge is offered only when the challenge is long enough to earn it.
export const badgesFor = (c, results) => {
  const best = bestStreak(c, results);
  const played = Object.values(results || {});
  const list = [3, 7, 14]
    .filter((n) => c.days.length >= n)
    .map((n) => ({
      id: `streak${n}`,
      emoji: n === 3 ? "🔥" : n === 7 ? "⚡" : "👑",
      title: `${n}-day streak`,
      detail: `Finish ${n} days in a row, each on its own day`,
      earned: best >= n,
    }));
  list.push({
    id: "perfect",
    emoji: "🎯",
    title: "Perfect score",
    detail: "Get every question right on one day",
    earned: played.some((r) => r?.total > 0 && r.score >= r.total),
  });
  list.push({
    id: "alldays",
    emoji: "🏆",
    title: "All days done",
    detail: `Finish all ${c.days.length} days`,
    earned: c.days.every((d) => results?.[d.date]),
  });
  return list;
};

// Badges earned now that the student hasn't been shown yet.
export const newBadges = (badges, seenIds = []) => badges.filter((b) => b.earned && !seenIds.includes(b.id));

// ISO week of a date, "2026-12-28" -> "2026-W53", the same weeks the leaderboard server uses (Monday start).
export const isoWeek = (key) => {
  const d = new Date(`${key}T00:00:00Z`);
  const weekday = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - weekday);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return `${d.getUTCFullYear()}-W${String(Math.ceil(((d - yearStart) / 86400000 + 1) / 7)).padStart(2, "0")}`;
};

// Leaderboard nickname: 3-15 letters, not a rude word. The server checks the same list; this only gives the
// student a message before sending. Keep both lists in step (studygarage-redeem-api/api/leaderboard.js).
const BAD_PARTS = ["fuck", "shit", "bitch", "bastard", "slut", "whore", "sex", "porn", "nude", "boob", "penis", "vagina",
  "chutiy", "madarchod", "behenchod", "bhenchod", "bhosd", "lanja", "dengu", "modda", "studygarage", "admin", "official"];
const BAD_NAMES = ["ass", "arse", "dick", "cock", "cunt", "gandu", "randi", "puku", "kutta", "kamina", "kaminey", "idiot",
  "stupid", "loser", "moderator", "teacher", "principal"];

// null when the nickname is fine, otherwise what to tell the student.
export const nicknameProblem = (raw) => {
  const name = String(raw || "").trim();
  if (!/^[A-Za-z]+$/.test(name)) return name ? "Use English letters only, no spaces or numbers." : "Type a nickname.";
  if (name.length < 3 || name.length > 15) return "Use 3 to 15 letters.";
  const lower = name.toLowerCase();
  if (BAD_PARTS.some((w) => lower.includes(w)) || BAD_NAMES.includes(lower)) return "Please pick a different nickname.";
  return null;
};

// "9thclass" or "9thClass" -> "9th class".
export const classLabel = (value) => String(value || "").replace(/^(\d+)(st|nd|rd|th)\s*class$/i, "$1$2 class");

// 1240 -> "1,240", 125000 -> "1,25,000" (Indian grouping, without relying on Intl on the phone).
export const formatCount = (n) => {
  const s = String(Math.max(0, Math.floor(Number(n) || 0)));
  if (s.length <= 3) return s;
  return `${s.slice(0, -3).replace(/\B(?=(\d{2})+$)/g, ",")},${s.slice(-3)}`;
};
