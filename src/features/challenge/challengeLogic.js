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
