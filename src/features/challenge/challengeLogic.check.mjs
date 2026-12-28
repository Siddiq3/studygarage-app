// Run: node src/features/challenge/challengeLogic.check.mjs
import assert from "node:assert/strict";
import {
  addDays, badgesFor, bestStreak, classLabel, coinsPerDay, dayLabel, dayState, formatCount, isActive, isValidConfig, isoWeek,
  newBadges, nicknameProblem, pickChallenge, prepareQuestions, splitSubject, streakOf, subjectStats, summary, tally,
} from "./challengeLogic.js";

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

// The chained next challenge takes over once the first is over.
const ssc = { id: "ssc-2027", folder: "ssc", examDate: "2027-03-15", days: [{ date: "2027-01-05", file: "day-1.json" }] };
const chained = { ...c, next: ssc };
assert.equal(pickChallenge(chained, "2026-12-30").id, "fa3-2027");
assert.equal(pickChallenge(chained, "2027-01-05").id, "ssc-2027");
assert.equal(pickChallenge(chained, "2027-03-16"), null);
assert.equal(pickChallenge({ ...chained, days: [] }, "2026-12-30").id, "ssc-2027"); // a broken first one is skipped
assert.equal(pickChallenge(null, "2026-12-30"), null);

// Badges.
const on = (score = 5, total = 10) => ({ score, total, onTime: true });
assert.equal(bestStreak(c, { "2026-12-28": on(), "2026-12-29": on(), "2026-12-31": on() }), 2);
assert.equal(bestStreak(c, { "2026-12-28": on(), "2026-12-29": { ...on(), onTime: false }, "2026-12-30": on() }), 1);
let badges = badgesFor(c, {});
assert.deepEqual(badges.map((b) => b.id), ["streak3", "perfect", "alldays"]); // 4 days: no 7- or 14-day badge
assert.ok(badges.every((b) => !b.earned));
const all = { "2026-12-28": on(10), "2026-12-29": on(), "2026-12-30": on(), "2026-12-31": { score: 3, total: 10, onTime: false } };
badges = badgesFor(c, all);
assert.deepEqual(badges.filter((b) => b.earned).map((b) => b.id), ["streak3", "perfect", "alldays"]);
const long = { ...c, days: Array.from({ length: 14 }, (_, i) => ({ date: addDays("2027-01-05", i), file: `d${i}.json` })) };
assert.deepEqual(badgesFor(long, {}).map((b) => b.id), ["streak3", "streak7", "streak14", "perfect", "alldays"]);
const seven = Object.fromEntries(long.days.slice(2, 9).map((d) => [d.date, on()]));
assert.deepEqual(badgesFor(long, seven).filter((b) => b.earned).map((b) => b.id), ["streak3", "streak7"]);
assert.deepEqual(newBadges(badgesFor(long, seven), ["streak3"]).map((b) => b.id), ["streak7"]);

// Leaderboard helpers, matching the server.
assert.equal(isoWeek("2026-12-28"), "2026-W53");
assert.equal(isoWeek("2027-01-04"), "2027-W01");
assert.equal(nicknameProblem("Ravi"), null);
assert.equal(nicknameProblem("Hassan"), null);
assert.ok(nicknameProblem("Ra"));
assert.ok(nicknameProblem("Ravi Kumar"));
assert.ok(nicknameProblem("Ravi9"));
assert.ok(nicknameProblem("Idiot"));
assert.ok(nicknameProblem("xxsexxx"));
assert.ok(nicknameProblem(""));
assert.equal(classLabel("9thClass"), "9th class");
assert.equal(classLabel("10thclass"), "10th class");
assert.deepEqual([0, 7, 999, 1240, 125000].map(formatCount), ["0", "7", "999", "1,240", "1,25,000"]);
console.log("challenge logic ok");
