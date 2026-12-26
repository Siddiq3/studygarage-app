// Run: node src/features/ssc27/ssc27Data.check.mjs
import assert from "node:assert/strict";
import { GOALS, SUBJECTS, TEXT, groupList, kindOf, shortTitle } from "./ssc27Data.js";

const pdf = (name, title = name) => ({ title, url: `https://siddiq3.github.io/Api/ssc27/SSC27-${name}-StudyGarage.pdf` });
const list = [
  pdf("Maths-Chapter-wise"),
  pdf("Maths-Quick-Revision"),
  pdf("Maths-CD-Grade"),
  pdf("Maths-Rising-Star"),
  pdf("Maths-AB-Grade"),
  { title: "Maths – Official Question Bank 2027 (BSE AP)", url: "https://x/bank.pdf" },
  { title: "Maths – 2027 Model Paper 1", url: "https://x/mp1.pdf" },
  { title: "Maths – Top 20 Questions", url: "https://x/top.pdf" },
  { title: "Blank", url: "" },
];

assert.deepEqual(list.slice(0, 8).map(kindOf), ["main", "rev", "cd", "rs", "ab", "official", "official", "more"]);
assert.equal(kindOf(pdf("Telugu-Ramayanam")), "rev");
assert.equal(shortTitle("Telugu – 2027 రామాయణం: ఆరు కాండల సారాంశం (StudyGarage)"), "రామాయణం: ఆరు కాండల సారాంశం");
assert.equal(shortTitle("Maths – 2027 Model Paper 1 (Telugu Medium)"), "Model Paper 1 (Telugu Medium)");
assert.equal(shortTitle("Maths – Rising Star (Level-1) · easy questions, start here (StudyGarage) · English medium"), "Rising Star (Level-1) · easy questions, start here");

const kinds = (items) => items.map((i) => i.kind);
assert.deepEqual(kinds(groupList(list, "pass").start), ["cd"]);
assert.deepEqual(kinds(groupList(list, "good").start), ["rs", "ab"]);
assert.deepEqual(kinds(groupList(list, "top").start), ["ab", "main"]);
const g = groupList(list, "good");
assert.deepEqual(kinds(g.ours), ["main", "rev", "cd"]); // the start PDFs are not listed twice
assert.equal(g.official.length, 2);
assert.equal(g.more.length, 1);
assert.deepEqual(groupList(list, null).start, []);
assert.equal(groupList(list, null).ours.length, 5);

// Every goal and subject has its words in both languages.
for (const lang of ["en", "te"]) for (const key of [...GOALS, ...GOALS.map((x) => `${x}Hint`)]) assert.ok(TEXT[lang][key], `${lang}.${key}`);
assert.deepEqual(Object.keys(TEXT.te).sort(), Object.keys(TEXT.en).sort());
assert.equal(new Set(SUBJECTS.map((s) => s.key)).size, 7);
console.log("ssc27Data: all checks passed");
