// Run: node src/features/ssc100/ssc100Plan.check.mjs
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { COINS, QUESTIONS_PER_TOPIC, REVISE_SECONDS, TEXT, dayComplete, topicKey, dayStatus, formatDate, formatTime, requiredSeconds, subjectState, isTaskDay, questionsForTopic, rewardsFor, streakOn, translator } from "./ssc100Plan.js";

// A five-day plan: a holiday in the middle must not break a streak.
const topic = (s, ch) => ({ s, t: ch, session: "1", slip: "", ch: [ch] });
const plan = {
  start: "2026-12-01",
  end: "2026-12-05",
  examStart: "2026-12-07",
  days: [
    { date: "2026-12-01", type: "study", topics: { 1: [topic("maths", "13. Statistics")], 2: [topic("maths", "13. Statistics")] } },
    { date: "2026-12-02", type: "study", topics: { 1: [topic("maths", "13. Statistics")] } },
    { date: "2026-12-03", type: "holiday" },
    { date: "2026-12-04", type: "study", topics: { 1: [topic("maths", "14. Probability")] } },
    { date: "2026-12-05", type: "study", topics: { 1: [topic("maths", "13. Statistics")] } },
  ],
};

// Day counting
assert.deepEqual(dayStatus(plan, "2026-11-30"), { phase: "before", daysToExam: 7, daysToStart: 1 });
assert.equal(dayStatus(plan, "2026-12-04").dayNumber, 4);
assert.equal(dayStatus(plan, "2026-12-04").daysToExam, 3);
assert.equal(dayStatus(plan, "2026-12-04").day.date, "2026-12-04");
assert.deepEqual(dayStatus(plan, "2026-12-07"), { phase: "exam" });
assert.equal(isTaskDay(plan.days[2], 1), false);
assert.equal(isTaskDay(plan.days[1], 2), false);

// Questions: only unflagged, right level and chapter; a returning chapter carries on with new questions.
const q = (id, level, chapter, flags = []) => ({ id, level, chapter, flags, type: "question", question: id });
const bank = {
  items: [
    ...Array.from({ length: 20 }, (_, i) => q(`s${i}`, 1, "13. Statistics")),
    q("broken", 1, "13. Statistics", ["symbols-lost"]),
    q("hard", 2, "13. Statistics"),
    q("other", 1, "14. Probability"),
  ],
};
const day1 = questionsForTopic(plan, bank, "2026-12-01", plan.days[0].topics[1][0], 1).map((x) => x.id);
const day2 = questionsForTopic(plan, bank, "2026-12-02", plan.days[1].topics[1][0], 1).map((x) => x.id);
const day5 = questionsForTopic(plan, bank, "2026-12-05", plan.days[4].topics[1][0], 1).map((x) => x.id);
assert.equal(day1.length, QUESTIONS_PER_TOPIC);
assert.ok(!day1.includes("broken") && !day1.includes("hard") && !day1.includes("other"));
assert.equal(day2[0], "s8", "second Statistics day starts after the first day's questions");
assert.equal(day5[0], "s16", "third Statistics day carries on and wraps round");
assert.equal(day5.length, QUESTIONS_PER_TOPIC);
assert.deepEqual(questionsForTopic(plan, bank, "2026-12-01", plan.days[0].topics[2][0], 2).map((x) => x.id), ["hard"]);

// Streak and coins
const done = (onTime = true) => ({ revise: true, practise: true, done: true, onTime });
let progress = { "2026-12-01": done(), "2026-12-02": done(), "2026-12-04": done() };
assert.equal(streakOn(plan, progress, 1, "2026-12-04"), 3, "the holiday on 3 Dec does not break the streak");
assert.deepEqual(rewardsFor(plan, progress, 1, "2026-12-04", "2026-12-04").map((r) => r.amount), [COINS.day]);
assert.deepEqual(rewardsFor(plan, progress, 1, "2026-12-02", "2026-12-04"), [], "a past day earns nothing");
assert.equal(streakOn(plan, { ...progress, "2026-12-02": done(false) }, 1, "2026-12-04"), 1, "a day ticked late breaks the streak");
progress = { ...progress, "2026-12-05": done() };
const last = rewardsFor(plan, progress, 1, "2026-12-05", "2026-12-05");
assert.deepEqual(last.map((r) => r.eventId), ["ssc100:day:2026-12-05", "ssc100:finish"]);
// A student who starts on day 2 can still finish the plan.
const lateStarter = { "2026-12-02": done(), "2026-12-04": done(), "2026-12-05": done() };
assert.ok(rewardsFor(plan, lateStarter, 1, "2026-12-05", "2026-12-05").some((r) => r.eventId === "ssc100:finish"));
// Missing a task day after starting loses the finish bonus.
const missed = { "2026-12-01": done(), "2026-12-04": done(), "2026-12-05": done() };
assert.ok(!rewardsFor(plan, missed, 1, "2026-12-05", "2026-12-05").some((r) => r.eventId === "ssc100:finish"));

assert.equal(formatDate("2026-12-09"), "Wed, 9 Dec");
assert.equal(formatDate("2027-03-14", "te"), "ఆది, 14 మార్చి");

// A subject cannot be finished in seconds: time on the page, a revision tick and every question ticked.
const ids = ["a", "b", "c"];
assert.equal(requiredSeconds(3), REVISE_SECONDS + 90);
assert.equal(requiredSeconds(0), 300, "revision topics without questions still need study time");
assert.equal(subjectState({ seconds: 10 }, ids).reviseReady, false);
assert.equal(subjectState({ seconds: REVISE_SECONDS }, ids).reviseReady, true);
assert.equal(subjectState({ seconds: 999, revised: true, practised: ["a", "b"] }, ids).canFinish, false, "one question not ticked");
assert.equal(subjectState({ seconds: 100, revised: true, practised: ids }, ids).canFinish, false, "ticked everything too fast");
assert.equal(subjectState({ seconds: 999, practised: ids }, ids).canFinish, false, "skipped revision");
assert.equal(subjectState({ seconds: 210, revised: true, practised: ids }, ids).canFinish, true);
// A day is done only when every subject of the day is
const twoSubjects = { topics: { 1: [topic("maths", "13. Statistics"), topic("physics", "11. Electricity")] } };
assert.equal(dayComplete(twoSubjects, 1, { subjects: { maths: { done: true } } }), false);
assert.equal(dayComplete(twoSubjects, 1, { subjects: { maths: { done: true }, physics: { done: true } } }), true);
// progress follows the subject, not its place in the list; a second session is "physics-2"
const repeat = [topic("telugu", "x"), topic("physics", "a"), topic("maths", "b"), topic("physics", "c")];
assert.deepEqual(repeat.map((_, i) => topicKey(repeat, i)), ["telugu", "physics", "maths", "physics-2"]);
assert.equal(dayComplete(plan.days[2], 1, {}), false, "a holiday is never 'done'");
assert.equal(formatTime(125), "2:05");
assert.equal(formatTime(-3), "0:00");

// Every English word has a Telugu one
assert.deepEqual(Object.keys(TEXT.te).sort(), Object.keys(TEXT.en).sort());
assert.equal(translator("te")("dayLine", { day: 9, left: 96 }), "9వ రోజు · పరీక్షకు 96 రోజులు");

// The real plan, when the QuizData repo is next to this one: a student who never misses earns a ₹10 voucher.
const real = `${homedir()}/Documents/Quizdata/QuizData/quizdata/ssc100/plan.json`;
if (existsSync(real)) {
  const full = JSON.parse(readFileSync(real, "utf8"));
  const status = dayStatus(full, "2026-12-09");
  assert.equal(translator("en")("dayLine", { day: status.dayNumber, left: status.daysToExam }), "Day 9 · 96 days to exam");
  for (const level of [1, 2]) {
    const taskDays = full.days.filter((d) => isTaskDay(d, level)).map((d) => d.date);
    const perfect = Object.fromEntries(taskDays.map((d) => [d, done()]));
    const coins = taskDays.flatMap((d) => rewardsFor(full, perfect, level, d, d)).filter((r, i, all) => all.findIndex((o) => o.eventId === r.eventId) === i);
    const total = coins.reduce((sum, r) => sum + r.amount, 0);
    assert.ok(total >= 1020, `level ${level}: ${total} coins is below the ₹10 voucher`);
    console.log(`real plan, level ${level}: ${taskDays.length} task days, ${total} coins for a perfect run`);
  }
}
console.log("ssc100Plan checks passed");
