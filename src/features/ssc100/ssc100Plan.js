// 100 Days Plan – SSC 2027: day counting, the day's questions, streak and coins. No React, no storage,
// so `node src/features/ssc100/ssc100Plan.check.mjs` can test it.
//
// Data (quizdata/ssc100 on GitHub, made by studygargae/ssc100/extract.py from the BSE AP PDFs):
//   plan.json  { start, end, examStart, subjects: {code: {en, te}},
//                days: [{ date, type, sessions, events, note, topics: { "1": [{ s, t, session, slip, ch }], "2": [...] } }] }
//   <subject>.json  { chapters, items: [{ id, type: "question"|"passage", chapter, level, marks, question, options,
//                     passage, questions, answer, explanation: { en, te }, flags }] }
// A question with any flag (needs a picture, lost √/fraction...) is never shown.

export const LEVELS = { 1: "rising", 2: "shining" };
// 9 a day over the 89 task days + 20 + 60 + 200 = 1,081: enough for one ₹10 voucher (1,020) if the plan is finished.
export const COINS = { day: 9, streak: { 7: 20, 30: 60 }, finish: 200 };
export const QUESTIONS_PER_TOPIC = 8;
export const DAY_TYPES = ["study", "fa3", "selfStudy", "preFinal", "grandTest", "holiday"];

const DAY_MS = 86400000;
// Date keys are local "YYYY-MM-DD"; noon avoids any daylight-saving edge.
export const daysBetween = (from, to) => Math.round((new Date(`${to}T12:00:00`) - new Date(`${from}T12:00:00`)) / DAY_MS);

// "plan": Day 9 · 96 days to exam.  "before": the plan has not started.  "exam": 15 Mar onwards.
export function dayStatus(plan, today) {
  if (today >= plan.examStart) return { phase: "exam" };
  const daysToExam = daysBetween(today, plan.examStart);
  if (today < plan.start) return { phase: "before", daysToExam, daysToStart: daysBetween(today, plan.start) };
  return { phase: "plan", daysToExam, dayNumber: daysBetween(plan.start, today) + 1, day: plan.days.find((d) => d.date === today) };
}

export const topicsFor = (day, level) => day?.topics?.[String(level)] || [];
export const isTaskDay = (day, level) => topicsFor(day, level).length > 0;
export const dayNumberOf = (plan, date) => daysBetween(plan.start, date) + 1;

// The questions for one topic of the day. A chapter comes back on several days (Statistics, Probability...):
// each time the list carries on from where the last day stopped, so a student meets new questions.
export function questionsForTopic(plan, bank, date, topic, level) {
  // A question without a level (Inter: Physics/Chemistry are the same for MPC and BiPC) is for every level.
  const pool = (bank?.items || []).filter((q) => !q.flags?.length && (q.level == null || String(q.level) === String(level)) && topic.ch.includes(q.chapter));
  if (!pool.length) return [];
  const before = plan.days
    .filter((d) => d.date < date)
    .flatMap((d) => topicsFor(d, level))
    .filter((t) => t.s === topic.s && t.ch.some((c) => topic.ch.includes(c))).length;
  const start = (before * QUESTIONS_PER_TOPIC) % pool.length;
  return [...pool.slice(start), ...pool.slice(0, start)].slice(0, QUESTIONS_PER_TOPIC);
}

// Each subject of the day is studied on its own page, and the time counts only while that page is open.
// "Revise" opens after REVISE_SECONDS; the subject finishes after every question is ticked and the page has been
// open long enough for the questions. A day is done when all its subjects are.
export const REVISE_SECONDS = 120;
export const SECONDS_PER_QUESTION = 30;
export const NO_QUESTION_SECONDS = 300; // revision / test-preparation topics have no question list
export const requiredSeconds = (questionCount) => (questionCount ? REVISE_SECONDS + SECONDS_PER_QUESTION * questionCount : NO_QUESTION_SECONDS);

// subject: { seconds, revised, practised: [question ids] }
export function subjectState(subject = {}, questionIds = []) {
  const seconds = subject.seconds || 0;
  const practised = new Set(subject.practised || []);
  const need = requiredSeconds(questionIds.length);
  return {
    seconds,
    need,
    reviseReady: seconds >= Math.min(REVISE_SECONDS, need),
    allPractised: questionIds.every((id) => practised.has(id)),
    canFinish: Boolean(subject.revised) && questionIds.every((id) => practised.has(id)) && seconds >= need,
  };
}

// Why a finished day paid no coins (claimDay), as TEXT keys.
export const PROBLEM_TEXT = { offline: "needInternet", timeWrong: "timeWrong" };

// Progress is saved per subject, not per position, so a plan update that adds a subject (Telugu on a day)
// cannot move a student's finished work onto another subject. A second session of the same subject on one
// day is "physics-2".
export const topicKey = (topics, index) => {
  const before = topics.slice(0, index).filter((t) => t.s === topics[index].s).length;
  return before ? `${topics[index].s}-${before + 1}` : topics[index].s;
};

export const dayComplete = (day, level, entry = {}) => {
  const topics = topicsFor(day, level);
  return topics.length > 0 && topics.every((_, i) => entry.subjects?.[topicKey(topics, i)]?.done);
};

// progress: { "2026-12-09": { subjects: { 0: { seconds, revised, practised, done } }, done, onTime } }.
// onTime is set only when the day is finished on its own date and the phone's date matches the internet's:
// streaks and coins count only those days. Past days stay open for study but earn nothing.
const doneOnTime = (progress, date) => Boolean(progress[date]?.done && progress[date]?.onTime);

// Task days finished on time in a row, ending at `date`. Holidays and days without a task do not break it.
export function streakOn(plan, progress, level, date) {
  let streak = 0;
  for (const day of [...plan.days].reverse()) {
    if (day.date > date || !isTaskDay(day, level)) continue;
    if (!doneOnTime(progress, day.date)) break;
    streak += 1;
  }
  return streak;
}

// Coins to give when `date` has just been marked done (progress already includes it). Event ids are fixed,
// and the wallet ignores an id it has seen, so calling this twice never pays twice.
export function rewardsFor(plan, progress, level, date, today) {
  if (plan.coins === false) return []; // Jr Inter plan: streaks only
  if (date !== today || !doneOnTime(progress, date)) return [];
  const day = dayNumberOf(plan, date);
  const out = [{ eventId: `ssc100:day:${date}`, amount: COINS.day, title: `100 Days Plan · Day ${day}` }];
  const streak = streakOn(plan, progress, level, date);
  for (const [days, amount] of Object.entries(COINS.streak)) {
    if (streak >= Number(days)) out.push({ eventId: `ssc100:streak:${days}`, amount, title: `100 Days Plan · ${days}-day streak` });
  }
  // Finished: every task day from the student's first finished day up to the plan's last task day, none missed.
  const taskDays = plan.days.filter((d) => isTaskDay(d, level)).map((d) => d.date);
  const first = Object.keys(progress).filter((d) => doneOnTime(progress, d)).sort()[0];
  if (date === taskDays[taskDays.length - 1] && taskDays.filter((d) => d >= first).every((d) => doneOnTime(progress, d))) {
    out.push({ eventId: "ssc100:finish", amount: COINS.finish, title: "100 Days Plan · Plan finished" });
  }
  return out;
}

// Every word on the plan screens, in both languages. Topic names stay as the official PDF prints them (English).
export const TEXT = {
  en: {
    cardEyebrow: "SSC 2027 · REVISION",
    cardTitle: "100 Days Plan – SSC 2027",
    dayLine: "Day {day} · {left} days to exam",
    beforeLine: "Starts 1 Dec · {left} days to exam",
    examLine: "All the best! 🎯",
    open: "Open today's plan",
    chooseLevel: "Choose your level",
    chooseLevelBody: "You can change it any time.",
    rising: "🌱 Rising Star",
    risingBody: "Pass with good marks: basics and important questions.",
    shining: "⭐ Shining Star",
    shiningBody: "Top marks: advanced questions.",
    change: "Change",
    today: "Today",
    sessions: "Today's school sessions",
    todaysWork: "Your work today",
    revise: "I revised the topic",
    reviseWait: "Revise the topic from your textbook · {time} left",
    practise: "I practised this question",
    finish: "Finish {subject}",
    finishWait: "Keep studying · {time} left",
    finishPractise: "Tick every question you practised",
    subjectDone: "{subject} done ✓",
    subjectsDone: "{done} of {total} subjects done",
    openSubject: "Study",
    dayDone: "Today's plan is done! +{coins} coins",
    dayDoneNoCoins: "This day is done ✓",
    timeWrong: "Your phone's date does not match today's date. Set it to automatic to earn coins.",
    needInternet: "Connect to the internet to collect today's coins.",
    pastNote: "Coins and streaks count only on the day itself. You can still study this day.",
    futureNote: "This day has not come yet. You can look ahead.",
    noTask: "No study topic in the plan for this day.",
    questions: "Important questions",
    showAnswer: "Show answer",
    hideAnswer: "Hide answer",
    answersSoon: "Answers will be added soon.",
    readPassage: "Read the passage",
    hidePassage: "Hide the passage",
    noQuestions: "Questions for this topic are coming soon.",
    slipTest: "Slip test syllabus: {text}",
    streak: "🔥 {days}-day streak",
    coinsEarned: "+{coins} coins",
    calendar: "All 100 days",
    loading: "Loading the plan…",
    offline: "Could not load the plan. Check your internet and try again.",
    retry: "Try again",
    footer: "Follows Mission March SSC-2027 plan. Official PDFs: bse.ap.gov.in",
    holiday: "Holiday",
    study: "Study day",
    fa3: "FA-3 test",
    selfStudy: "Self study at home",
    preFinal: "Pre-final exam",
    grandTest: "Grand test",
    marks: "{marks} marks",
  },
  te: {
    cardEyebrow: "SSC 2027 · రివిజన్",
    cardTitle: "100 రోజుల ప్రణాళిక – SSC 2027",
    dayLine: "{day}వ రోజు · పరీక్షకు {left} రోజులు",
    beforeLine: "డిసెంబర్ 1న మొదలు · పరీక్షకు {left} రోజులు",
    examLine: "ఆల్ ది బెస్ట్! 🎯",
    open: "ఈరోజు ప్రణాళిక చూడండి",
    chooseLevel: "మీ స్థాయిని ఎంచుకోండి",
    chooseLevelBody: "ఎప్పుడైనా మార్చుకోవచ్చు.",
    rising: "🌱 రైజింగ్ స్టార్",
    risingBody: "మంచి మార్కులతో పాస్: ముఖ్యమైన ప్రాథమిక ప్రశ్నలు.",
    shining: "⭐ షైనింగ్ స్టార్",
    shiningBody: "టాప్ మార్కులు: కఠినమైన ప్రశ్నలు.",
    change: "మార్చు",
    today: "ఈరోజు",
    sessions: "ఈరోజు స్కూల్ పీరియడ్లు",
    todaysWork: "ఈరోజు మీ పని",
    revise: "పాఠం రివిజన్ చేశాను",
    reviseWait: "పాఠ్యపుస్తకం నుండి రివిజన్ చేయండి · ఇంకా {time}",
    practise: "ఈ ప్రశ్న ప్రాక్టీస్ చేశాను",
    finish: "{subject} పూర్తి",
    finishWait: "చదువుతూ ఉండండి · ఇంకా {time}",
    finishPractise: "ప్రాక్టీస్ చేసిన ప్రతి ప్రశ్నను టిక్ చేయండి",
    subjectDone: "{subject} పూర్తయింది ✓",
    subjectsDone: "{total}లో {done} సబ్జెక్టులు పూర్తి",
    openSubject: "చదవండి",
    dayDone: "ఈరోజు ప్రణాళిక పూర్తి! +{coins} కాయిన్లు",
    dayDoneNoCoins: "ఈ రోజు పూర్తయింది ✓",
    timeWrong: "మీ ఫోన్ తేదీ సరిగా లేదు. కాయిన్ల కోసం తేదీని ఆటోమేటిక్‌గా పెట్టండి.",
    needInternet: "ఈరోజు కాయిన్లు పొందడానికి ఇంటర్నెట్ ఆన్ చేయండి.",
    pastNote: "కాయిన్లు, స్ట్రీక్ ఆ రోజే లెక్కలోకి వస్తాయి. ఈ రోజును ఇప్పుడూ చదవవచ్చు.",
    futureNote: "ఈ రోజు ఇంకా రాలేదు. ముందుగా చూడవచ్చు.",
    noTask: "ఈ రోజు ప్రణాళికలో చదువు అంశం లేదు.",
    questions: "ముఖ్యమైన ప్రశ్నలు",
    showAnswer: "జవాబు చూడండి",
    hideAnswer: "జవాబు దాచండి",
    answersSoon: "జవాబులు త్వరలో జోడిస్తాం.",
    readPassage: "పాసేజ్ చదవండి",
    hidePassage: "పాసేజ్ దాచండి",
    noQuestions: "ఈ అంశం ప్రశ్నలు త్వరలో వస్తాయి.",
    slipTest: "స్లిప్ టెస్ట్ సిలబస్: {text}",
    streak: "🔥 {days} రోజుల స్ట్రీక్",
    coinsEarned: "+{coins} కాయిన్లు",
    calendar: "మొత్తం 100 రోజులు",
    loading: "ప్రణాళిక లోడ్ అవుతోంది…",
    offline: "ప్రణాళిక లోడ్ కాలేదు. ఇంటర్నెట్ చూసి మళ్ళీ ప్రయత్నించండి.",
    retry: "మళ్ళీ ప్రయత్నించండి",
    footer: "Mission March SSC-2027 ప్రణాళిక ప్రకారం. అధికారిక PDFలు: bse.ap.gov.in",
    holiday: "సెలవు",
    study: "చదువు రోజు",
    fa3: "FA-3 పరీక్ష",
    selfStudy: "ఇంటి వద్ద స్వయం అధ్యయనం",
    preFinal: "ప్రీ-ఫైనల్ పరీక్ష",
    grandTest: "గ్రాండ్ టెస్ట్",
    marks: "{marks} మార్కులు",
  },
};

// "Wed, 9 Dec" / "బుధ, 9 డిసెం". Written out by hand: Android's JS engine has patchy Telugu date support.
const NAMES = {
  en: { day: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], month: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] },
  te: { day: ["ఆది", "సోమ", "మంగళ", "బుధ", "గురు", "శుక్ర", "శని"], month: ["జన", "ఫిబ్ర", "మార్చి", "ఏప్రి", "మే", "జూన్", "జులై", "ఆగ", "సెప్టెం", "అక్టో", "నవం", "డిసెం"] },
};
export const formatDate = (key, lang = "en") => {
  const d = new Date(`${key}T12:00:00`);
  const names = NAMES[lang] || NAMES.en;
  return `${names.day[d.getDay()]}, ${d.getDate()} ${names.month[d.getMonth()]}`;
};

export const formatTime = (seconds) => {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

// The level choice. A plan can bring its own in plan.json ("levels", e.g. MPC / BiPC) with their words in "text".
export const DEFAULT_LEVELS = [
  ["1", "rising", "risingBody"],
  ["2", "shining", "shiningBody"],
];
export const levelsOf = (plan) => plan?.levels || DEFAULT_LEVELS;
export const levelTitle = (plan, level) => (levelsOf(plan).find(([id]) => id === String(level)) || levelsOf(plan)[0])[1];

// `own` is plan.json's "text" ({ en: {...}, te: {...} }): a plan's own words win over the SSC ones below.
export const translator = (lang, own) => (key, vars) => {
  const template = own?.[lang]?.[key] ?? own?.en?.[key] ?? (TEXT[lang] || TEXT.en)[key] ?? TEXT.en[key] ?? key;
  return vars ? template.replace(/\{(\w+)\}/g, (_, name) => vars[name] ?? "") : template;
};
