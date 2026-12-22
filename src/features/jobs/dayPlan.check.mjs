// Run: node src/features/jobs/dayPlan.check.mjs [path/to/day-plans.json]
// With a path, every plan in that file must pass the app's own check.
import assert from "assert";
import { readFileSync } from "fs";
import {
  findDayPlan,
  findDayPlans,
  addDays,
  dayMinutes,
  dayOnDate,
  isDayDone,
  isValidPlan,
  joinDay,
  latestStart,
  planTranslator,
  readPlans,
  startForJoinDay,
  summary,
  toggleDay,
  toggleTick,
  topicFor,
} from "./dayPlanLogic.js";

const slots = [
  { id: "maths", name: "Maths", minutes: 60 },
  { id: "news", name: "News", minutes: 30 },
  { id: "test", name: "Test", minutes: 120 },
];
const day = (n, type = "study") =>
  type === "test"
    ? { day: n, type, tasks: [{ slot: "test", text: "Test" }] }
    : { day: n, type, tasks: [{ slot: "maths", text: "Percentage", quiz: { group: "Maths", chapter: "Percentage" } }, { slot: "news", text: "Paper" }] };
const plan = {
  id: "p",
  jobId: "job",
  name: "Plan",
  short: "5-day plan",
  examDate: "2027-02-28",
  examName: "Exam",
  intro: "Intro",
  howTo: ["Start"],
  slots,
  phases: [{ from: 1, to: 5, name: "All" }],
  days: [day(1), day(2), day(3, "test"), day(4), day(5)],
  facts: [{ text: "Fact", status: "confirmed" }],
  source: { label: "Board", note: "Note", url: "https://example.org" },
};

assert.ok(isValidPlan(plan));
assert.ok(!isValidPlan({ ...plan, days: [day(2)] }), "days must count from 1");
assert.ok(!isValidPlan({ ...plan, days: [{ ...day(1), tasks: [{ slot: "maths", text: "a" }, { slot: "maths", text: "b" }] }] }), "one task per slot");
assert.ok(!isValidPlan({ ...plan, days: [{ ...day(1), tasks: [{ slot: "nope", text: "a" }] }] }), "unknown slot");
assert.ok(!isValidPlan({ ...plan, source: { ...plan.source, url: "http://x" } }), "https only");
assert.ok(!isValidPlan({ ...plan, examDate: "28 Feb" }));
assert.equal(readPlans({ schema: 2, plans: [plan] }), null);
assert.deepEqual(readPlans({ schema: 1, plans: [plan, { id: "bad" }] }).plans.map((p) => p.id), ["p"]);

assert.equal(addDays("2026-12-31", 1), "2027-01-01");
assert.equal(addDays("2027-03-01", -1), "2027-02-28");
assert.equal(dayMinutes(plan, plan.days[0]), 90);

// Day counting
assert.equal(dayOnDate(plan, null, "2027-01-01"), 0);
assert.equal(dayOnDate(plan, "2027-01-02", "2027-01-01"), 0);
assert.equal(dayOnDate(plan, "2027-01-01", "2027-01-01"), 1);
assert.equal(dayOnDate(plan, "2027-01-01", "2027-01-05"), 5);
assert.equal(dayOnDate(plan, "2027-01-01", "2027-02-01"), 6, "past the end");

// Starting late: the last day still lands two days before the exam.
assert.equal(latestStart(plan), "2027-02-22"); // Day 5 = 26 Feb
assert.equal(joinDay(plan, "2027-02-01"), 1);
assert.equal(joinDay(plan, "2027-02-24"), 3);
assert.equal(dayOnDate(plan, startForJoinDay("2027-02-24", 3), "2027-02-24"), 3);

// Ticks
let progress = { start: "2027-01-01", ticks: {} };
progress = toggleTick(progress, 1, "maths");
assert.ok(!isDayDone(plan.days[0], progress.ticks[1]));
progress = toggleTick(progress, 1, "news");
assert.ok(isDayDone(plan.days[0], progress.ticks[1]));
progress = toggleTick(progress, 1, "news");
assert.ok(!isDayDone(plan.days[0], progress.ticks[1]));
progress = toggleDay(progress, plan.days[0]);
assert.ok(isDayDone(plan.days[0], progress.ticks[1]));
assert.deepEqual(toggleDay(progress, plan.days[0]).ticks[1], []);
progress = toggleDay(progress, plan.days[2]);

const s = summary(plan, progress, "2027-01-04");
assert.equal(s.current, 4);
assert.equal(s.doneCount, 2);
assert.equal(s.behind, 1, "Day 2 open; today (Day 4) does not count");
assert.equal(s.firstOpen, 2);
assert.equal(s.percent, 40);

// Topic links
const topics = [{ group: "Maths", chapter: "Percentage", slug: "percentage" }];
assert.equal(topicFor(plan.days[0].tasks[0], topics).slug, "percentage");
assert.equal(topicFor(plan.days[0].tasks[1], topics), null);

// Translations: the plan's own first, then the app's dictionary, then English. Bad entries are dropped.
const read2 = readPlans({ schema: 1, plans: [{ ...plan, i18n: { te: { Percentage: "శాతం", Bad: 5 }, xx: "nope" } }] });
assert.deepEqual(read2.plans[0].i18n, { te: { Percentage: "శాతం" } });
const appT = (text, vars) => (text === "Day {n}" ? "{n}వ రోజు" : text).replace(/\{(\w+)\}/g, (_, k) => vars?.[k] ?? "");
const tp = planTranslator(read2.plans[0], "te", appT);
assert.equal(tp("Percentage"), "శాతం");
assert.equal(tp("Day {n}", { n: 3 }), "3వ రోజు");
assert.equal(tp("Paper"), "Paper");
assert.equal(planTranslator(read2.plans[0], "en", appT)("Percentage"), "Percentage");
assert.equal(planTranslator(undefined, "te", appT)("Paper"), "Paper");

// The published file, when given
const file = process.argv[2];
if (file) {
  const data = JSON.parse(readFileSync(file, "utf8"));
  const read = readPlans(data);
  assert.ok(read, "schema");
  assert.equal(read.plans.length, data.plans.length, "every plan in the file passes the check");
  for (const p of read.plans) {
    for (const d of p.days) for (const task of d.tasks) for (const r of task.revise || []) assert.ok(r >= 1 && r < d.day, `Day ${d.day} revises Day ${r}`);
    const daily = p.days.filter((d) => d.type === "study").map((d) => dayMinutes(p, d));
    for (const [lang, table] of Object.entries(p.i18n)) {
      const texts = p.days.flatMap((d) => d.tasks.map((task) => task.text));
      const missing = texts.filter((text) => !table[text]);
      assert.equal(missing.length, 0, `${p.id} ${lang}: no translation for ${missing[0]}`);
      console.log(`${p.id}: ${lang} has ${Object.keys(table).length} texts`);
    }
    console.log(`${p.id}: ${p.days.length} days, study days ${Math.min(...daily)} to ${Math.max(...daily)} minutes`);
  }
}
// Several plans per job: the planId picks one, and a stale or missing planId falls back to the first.
{
  const two = [{ id: "si", jobId: "ap-police" }, { id: "pc", jobId: "ap-police" }, { id: "x", jobId: "other" }];
  assert.deepEqual(findDayPlans(two, "ap-police").map((p) => p.id), ["si", "pc"]);
  assert.equal(findDayPlan(two, "ap-police", "pc").id, "pc");
  assert.equal(findDayPlan(two, "ap-police").id, "si");
  assert.equal(findDayPlan(two, "ap-police", "gone").id, "si");
  assert.equal(findDayPlan(two, "none"), undefined);
}
console.log("ok");
