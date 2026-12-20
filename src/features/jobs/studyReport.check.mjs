// Run: node src/features/jobs/studyReport.check.mjs
import { buildStudyReport, buildWeekPlan } from "./studyReport.js";
import assert from "assert";
const h = [
  { subject:"QA", chapter:"Averages", correct:2, incorrect:5, at:"1" },
  { subject:"QA", chapter:"Interest", correct:7, incorrect:1, at:"2" },
  { subject:"QA", chapter:"Interest", correct:3, incorrect:0, at:"3" },
  { subject:"GA", chapter:"Geography", correct:1, incorrect:1, at:"4" },
  { kind:"mock", score:100, max:200, correct:50, incorrect:50, skipped:0, at:"5", topics:[{subject:"QA",chapter:"Averages",correct:1,total:4},{subject:"EN",chapter:"Correct English",correct:5,total:7}] },
  { kind:"mock", score:20, max:200, at:"6" },
];
const topics=[{subject:"QA",chapter:"Averages"},{subject:"QA",chapter:"Time and work"},{subject:"GA",chapter:"Geography"}];
const r = buildStudyReport(h, topics);
assert.deepEqual(r.weak.map(x=>x.chapter), ["Averages"]); // 3/11
assert.deepEqual(r.strong.map(x=>x.chapter), ["Interest"]); // 10/11
assert.deepEqual(r.okay.map(x=>x.chapter), ["Correct English"]); // 5/7=71%
assert.deepEqual(r.tooFew.map(x=>x.chapter), ["Geography"]);
assert.deepEqual(r.untried.map(x=>x.chapter), ["Time and work"]);
const plan = buildWeekPlan(r, {hasMock:true});
assert.equal(plan.at(-1).mock, true);
console.log("ok");
