// Day-by-day exam plans: checks and day counting. No React and no storage, so
// `node src/features/jobs/dayPlan.check.mjs` can test it.
//
// Data (QuizData quizdata/careers/day-plans.json):
//   { schema: 1, checked, plans: [{ id, jobId, name, short, examDate, examName, hours, intro, howTo: [text],
//     slots: [{ id, name, minutes, icon }], phases: [{ from, to, name }],
//     days: [{ day, type, title?, note?, tasks: [{ slot, text, minutes?, quiz?: { group, chapter }, practice?, revise?: [day] }] }],
//     facts: [{ text, status: confirmed | reported | check }], source: { label, url, note }, extras: [{ title, icon, rows }],
//     i18n?: { [lang]: { [English text]: translation } } }] }
// A student's progress: { start: "YYYY-MM-DD", ticks: { [day]: [slot ids] } }. Ticks are kept by slot, so a
// plan update that rewords a task keeps the tick.

export const SCHEMA = 1;
export const DAY_TYPES = ["study", "test", "mock", "light"];
export const FACT_STATUSES = ["confirmed", "reported", "check"];

const DAY_MS = 86400000;
const isText = (value) => typeof value === "string" && value.trim().length > 0;
const isTextList = (value) => Array.isArray(value) && value.length > 0 && value.every(isText);
const isDateKey = (value) => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(new Date(`${value}T12:00:00`).getTime());
// Opened from the app, so only https links are allowed.
const isSafeLink = (url) => /^https:\/\/[^\s]+$/.test(url || "");

export const dateKey = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
// Date keys are local "YYYY-MM-DD"; noon keeps clear of any daylight-saving edge.
export const daysBetween = (from, to) => Math.round((new Date(`${to}T12:00:00`) - new Date(`${from}T12:00:00`)) / DAY_MS);
export const addDays = (key, count) => {
  const date = new Date(`${key}T12:00:00`);
  date.setDate(date.getDate() + count);
  return dateKey(date);
};

const isValidTask = (task, slotIds) =>
  slotIds.has(task?.slot) &&
  isText(task.text) &&
  (task.minutes == null || (Number.isInteger(task.minutes) && task.minutes > 0)) &&
  (task.quiz == null || (isText(task.quiz.group) && isText(task.quiz.chapter))) &&
  (task.revise == null || (Array.isArray(task.revise) && task.revise.every(Number.isInteger)));

const isValidDay = (day, index, slotIds) =>
  day?.day === index + 1 &&
  DAY_TYPES.includes(day.type) &&
  (day.title == null || isText(day.title)) &&
  (day.note == null || isText(day.note)) &&
  Array.isArray(day.tasks) &&
  day.tasks.length > 0 &&
  day.tasks.every((task) => isValidTask(task, slotIds)) &&
  // One task per slot on a day: ticks are saved by slot.
  new Set(day.tasks.map((task) => task.slot)).size === day.tasks.length;

export const isValidPlan = (plan) => {
  if (!plan || !Array.isArray(plan.slots) || !Array.isArray(plan.days)) return false;
  const slotIds = new Set(plan.slots.map((slot) => slot?.id));
  return (
    isText(plan.id) &&
    isText(plan.jobId) &&
    isText(plan.name) &&
    isText(plan.short) &&
    isDateKey(plan.examDate) &&
    isText(plan.examName) &&
    isText(plan.intro) &&
    isTextList(plan.howTo) &&
    plan.slots.every((slot) => isText(slot?.id) && isText(slot.name) && Number.isInteger(slot.minutes) && slot.minutes > 0) &&
    slotIds.size === plan.slots.length &&
    Array.isArray(plan.phases) &&
    plan.phases.every((phase) => Number.isInteger(phase?.from) && Number.isInteger(phase.to) && phase.from <= phase.to && isText(phase.name)) &&
    plan.days.length > 0 &&
    plan.days.every((day, index) => isValidDay(day, index, slotIds)) &&
    Array.isArray(plan.facts) &&
    plan.facts.every((fact) => isText(fact?.text) && FACT_STATUSES.includes(fact.status)) &&
    isText(plan.source?.label) &&
    isText(plan.source?.note) &&
    (plan.source.url == null || isSafeLink(plan.source.url)) &&
    (plan.extras == null || (Array.isArray(plan.extras) && plan.extras.every((extra) => isText(extra?.title) && isTextList(extra.rows))))
  );
};

// Translations are optional: anything that is not text-to-text is dropped, and the English shows instead.
const cleanI18n = (i18n) => {
  if (!i18n || typeof i18n !== "object" || Array.isArray(i18n)) return {};
  const out = {};
  for (const [lang, table] of Object.entries(i18n)) {
    if (!table || typeof table !== "object" || Array.isArray(table)) continue;
    out[lang] = Object.fromEntries(Object.entries(table).filter(([from, to]) => isText(from) && isText(to)));
  }
  return out;
};

// Plans that fail the check are dropped one by one, so a typo in one plan cannot hide the others.
export const readPlans = (data) => {
  if (data?.schema !== SCHEMA || !Array.isArray(data.plans)) return null;
  return {
    plans: data.plans.filter(isValidPlan).map((plan) => ({ ...plan, i18n: cleanI18n(plan.i18n) })),
    checked: isText(data.checked) ? data.checked : null,
  };
};

// Wraps the app's translator: a plan's own translation wins, then the app's dictionary, then English.
export const planTranslator = (plan, lang, t) => (text, vars) => t(plan?.i18n?.[lang]?.[text] ?? text, vars);

// A job can have several plans (AP Police: SI and Constable). Without a planId, the first one is used.
export const findDayPlans = (plans, jobId) => (plans || []).filter((plan) => plan.jobId === jobId);
export const findDayPlan = (plans, jobId, planId) =>
  findDayPlans(plans, jobId).find((plan) => !planId || plan.id === planId) || findDayPlans(plans, jobId)[0];

export const slotOf = (plan, task) => plan.slots.find((slot) => slot.id === task.slot);
export const taskMinutes = (plan, task) => task.minutes ?? slotOf(plan, task)?.minutes ?? 0;
export const dayMinutes = (plan, day) => day.tasks.reduce((sum, task) => sum + taskMinutes(plan, task), 0);
export const phaseOf = (plan, dayNumber) => plan.phases.find((phase) => dayNumber >= phase.from && dayNumber <= phase.to);
export const dateOfDay = (start, dayNumber) => addDays(start, dayNumber - 1);

// The last start date that still finishes the plan two days before the exam.
export const latestStart = (plan) => addDays(plan.examDate, -(plan.days.length + 1));

// Day 1 is the start date. 0 means the plan has not started; days.length + 1 means every day has passed.
export const dayOnDate = (plan, start, today) => {
  if (!start) return 0;
  const number = daysBetween(start, today) + 1;
  if (number < 1) return 0;
  return Math.min(number, plan.days.length + 1);
};

// A student who starts late joins the plan part way, so that Day N still lands two days before the exam.
export const joinDay = (plan, today) => Math.max(1, daysBetween(latestStart(plan), today) + 1);
export const startForJoinDay = (today, dayNumber) => addDays(today, -(dayNumber - 1));

export const isDayDone = (day, ticked = []) => day.tasks.every((task) => ticked.includes(task.slot));

export function summary(plan, progress, today) {
  const ticks = progress?.ticks || {};
  const current = dayOnDate(plan, progress?.start, today);
  const done = plan.days.filter((day) => isDayDone(day, ticks[day.day]));
  // Days that have passed (or today) but are not finished, in order.
  const open = plan.days.filter((day) => day.day <= Math.min(current, plan.days.length) && !isDayDone(day, ticks[day.day]));
  return {
    current,
    total: plan.days.length,
    doneCount: done.length,
    percent: Math.round((done.length / plan.days.length) * 100),
    // Earlier days still open: today is not counted as behind.
    behind: open.filter((day) => day.day < current).length,
    firstOpen: open[0]?.day ?? null,
    daysToExam: daysBetween(today, plan.examDate),
  };
}

// The practice topic for a task, from the topics commonPractice.js loads for the job. Null when it is not published.
export const topicFor = (task, topics) =>
  task?.quiz ? (topics || []).find((topic) => topic.group === task.quiz.group && topic.chapter === task.quiz.chapter) || null : null;

// Ticks one slot on or off and returns the new progress. Never changes the input.
export function toggleTick(progress, dayNumber, slot) {
  const ticks = progress?.ticks || {};
  const list = ticks[dayNumber] || [];
  const next = list.includes(slot) ? list.filter((item) => item !== slot) : [...list, slot];
  return { ...progress, ticks: { ...ticks, [dayNumber]: next } };
}

// Marks every task of the day done, or clears the day when it is already done.
export function toggleDay(progress, day) {
  const ticks = progress?.ticks || {};
  const next = isDayDone(day, ticks[day.day]) ? [] : day.tasks.map((task) => task.slot);
  return { ...progress, ticks: { ...ticks, [day.day]: next } };
}
