// Turns a goal's quiz history into strong and weak topics and a plan for the next 7 days.
// Practice quizzes record one topic each; mock tests record every topic in the paper.

export const MIN_ANSWERED = 5; // Fewer answers than this say too little to call a topic strong or weak.
const RECENT_ATTEMPTS = 3; // Only the latest attempts count, so a topic can recover once the student improves.
const STRONG_FROM = 0.8;
const WEAK_BELOW = 0.6;

const key = (subject, chapter) => `${subject}|${chapter}`;

// One entry per topic attempt, oldest first, from both kinds of history item.
const attempts = (history) =>
  history.flatMap((item) => {
    if (Array.isArray(item.topics)) {
      return item.topics.map((topic) => ({ subject: topic.subject, chapter: topic.chapter, correct: topic.correct, total: topic.total, at: item.at }));
    }
    if (item.kind !== "mock" && item.chapter) {
      const total = (item.correct || 0) + (item.incorrect || 0);
      return [{ subject: item.subject, chapter: item.chapter, correct: item.correct || 0, total, at: item.at }];
    }
    return [];
  }).filter((entry) => entry.subject && entry.chapter && entry.total > 0);

export const levelOf = (accuracy) => (accuracy >= STRONG_FROM ? "strong" : accuracy < WEAK_BELOW ? "weak" : "okay");

// topics: what QuizData offers for this exam ({ subject, chapter, slug, file }), so untried ones can be listed.
export const buildStudyReport = (history = [], topics = []) => {
  const byTopic = new Map();
  for (const entry of attempts(history)) {
    const id = key(entry.subject, entry.chapter);
    if (!byTopic.has(id)) byTopic.set(id, { subject: entry.subject, chapter: entry.chapter, list: [] });
    byTopic.get(id).list.push(entry);
  }

  const rated = [];
  const tooFew = [];
  for (const topic of byTopic.values()) {
    const recent = topic.list.slice(-RECENT_ATTEMPTS);
    const correct = recent.reduce((sum, entry) => sum + entry.correct, 0);
    const total = recent.reduce((sum, entry) => sum + entry.total, 0);
    const row = { subject: topic.subject, chapter: topic.chapter, correct, total, accuracy: correct / total, attempts: topic.list.length, lastAt: topic.list[topic.list.length - 1].at };
    if (total < MIN_ANSWERED) tooFew.push(row);
    else rated.push({ ...row, level: levelOf(row.accuracy) });
  }
  rated.sort((a, b) => a.accuracy - b.accuracy);

  const seen = new Set(byTopic.keys());
  const untried = topics.filter((topic) => !seen.has(key(topic.subject, topic.chapter)));
  const mocks = history.filter((item) => item.kind === "mock" && item.max > 0).map((item) => ({ at: item.at, percent: Math.round((item.score / item.max) * 100) }));

  return {
    weak: rated.filter((row) => row.level === "weak"),
    okay: rated.filter((row) => row.level === "okay"),
    strong: rated.filter((row) => row.level === "strong").reverse(),
    tooFew,
    untried,
    mocks,
    answered: rated.concat(tooFew).reduce((sum, row) => sum + row.total, 0),
  };
};

// Seven days: weakest topics first, then okay ones, then new topics, with a mock test to finish when the exam has one.
export const buildWeekPlan = (report, { hasMock = false } = {}) => {
  const queue = [
    ...report.weak.map((row) => ({ ...row, why: "weak" })),
    ...report.okay.map((row) => ({ ...row, why: "okay" })),
    ...report.tooFew.map((row) => ({ ...row, why: "more" })),
    ...report.untried.map((row) => ({ ...row, why: "new" })),
  ];
  const days = [];
  const studyDays = hasMock ? 6 : 7;
  for (let day = 1; day <= studyDays && queue.length; day += 1) {
    const focus = queue.shift();
    // Pair a weak topic with a quick revision of a strong one, so practice never feels like only failing.
    const revise = report.strong.length ? report.strong[(day - 1) % report.strong.length] : null;
    days.push({ day, focus, revise });
  }
  if (hasMock && days.length) days.push({ day: days.length + 1, mock: true });
  return days;
};
