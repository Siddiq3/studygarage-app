// Run: node src/features/challenge/challengeLogic.check.mjs
import assert from "node:assert/strict";
import { addDays, coinsPerDay, dayLabel, dayState, isActive, isValidConfig, prepareQuestions, splitSubject, streakOf, subjectStats, summary, tally } from "./challengeLogic.js";

const c = {
  id: "fa3-2027", folder: "f", examDate: "2027-01-04", coinsPerDay: 10,
  days: ["2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31"].map((date, i) => ({ date, file: `day-${i + 1}.json` })),
};
assert.ok(isValidConfig(c));
assert.ok(!isValidConfig({ ...c, days: [c.days[1], c.days[0]] }));
assert.ok(!isValidConfig(null));
assert.equal(addDays("2026-12-31", 1), "2027-01-01");
assert.equal(dayLabel("2026-12-28"), "Mon 28 Dec");

assert.ok(isActive(c, "2027-01-04"));
assert.ok(!isActive(c, "2027-01-05"));

const r = { "2026-12-28": { score: 8, total: 10, onTime: true }, "2026-12-29": { score: 5, total: 10, onTime: true } };
assert.equal(dayState(c.days[0], r, "2026-12-30"), "done");
assert.equal(dayState(c.days[2], r, "2026-12-30"), "today");
assert.equal(dayState(c.days[3], r, "2026-12-30"), "locked");
assert.equal(dayState(c.days[2], r, "2026-12-31"), "missed");

assert.equal(streakOf(c, r, "2026-12-30"), 2);           // today still open: counts from yesterday
assert.equal(streakOf(c, { ...r, "2026-12-30": { onTime: true } }, "2026-12-30"), 3);
assert.equal(streakOf(c, r, "2026-12-31"), 0);           // missed the 30th
assert.equal(streakOf(c, { "2026-12-28": { onTime: false } }, "2026-12-28"), 0); // a practice play is no streak

const s = summary(c, r, "2026-12-30");
assert.deepEqual([s.dayNumber, s.todayDone, s.done, s.total, s.toExam, s.nextDate], [3, false, 2, 4, 5, "2026-12-31"]);
assert.equal(summary(c, {}, "2026-12-20").beforeStart, true);
assert.equal(summary(c, {}, "2027-01-02").index, -1);

assert.equal(coinsPerDay({ coinsPerDay: 1000 }), 50);
assert.equal(coinsPerDay({}), 0);

assert.deepEqual(splitSubject("[Maths] 3/5 as a percentage is"), ["Maths", "3/5 as a percentage is"]);
assert.deepEqual(splitSubject("No tag"), ["", "No tag"]);
const q = prepareQuestions([{ question: "[Hindi] x", correct_answer: "a", incorrect_answers: ["b", "c", "d"] }, { question: "bad" }]);
assert.equal(q.length, 1);
assert.deepEqual([...q[0].options].sort(), ["a", "b", "c", "d"]);
assert.equal(q[0].subject, "Hindi");
const t1 = tally([{ subject: "Maths", right: true }, { subject: "Maths", right: false }, { subject: "Social", right: true }]);
assert.deepEqual(t1, { Maths: [1, 2], Social: [1, 1] });
const st = subjectStats({ a: { subjects: t1 }, b: { subjects: { Maths: [2, 2] } }, c: {} });
assert.deepEqual(st.map((s) => [s.subject, s.percent]), [["Social", 100], ["Maths", 75]]);
console.log("challenge logic ok");
