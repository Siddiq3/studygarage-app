// Run: node src/features/ssc27/ssc27Data.check.mjs
import assert from "node:assert/strict";
import { GOALS, SUBJECTS, TEXT, groupList, isLive, isNew, kindOf, sectionsOf, shortTitle, titleOf } from "./ssc27Data.js";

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

// Content added later: sections come first and leave the other groups; dates hide and badge items.
const fa3 = { title: "FA3 Model Paper 1", te: "FA3 మోడల్ పేపర్ 1", url: "https://x/fa3-1.pdf", section: "FA3 exam", added: "2027-01-10", until: "2027-02-01" };
const withFa3 = [...list, fa3, { ...fa3, url: "https://x/fa3-key.pdf", title: "FA3 answers" }];
const g3 = groupList(withFa3, "good", "2027-01-12");
assert.deepEqual(g3.sections.map((s) => [s.name, s.items.length]), [["FA3 exam", 2]]);
assert.equal(g3.more.length, 1); // the FA3 "Model Paper" did not fall into official/more
assert.equal(g3.official.length, 2);
assert.deepEqual(groupList(withFa3, "good", "2027-02-02").sections, []); // past "until": gone
assert.equal(groupList(withFa3, "good").sections.length, 1); // no date given: nothing filtered
assert.ok(isNew(fa3, "2027-01-16") && !isNew(fa3, "2027-01-17") && !isNew(fa3, "2027-01-09") && !isNew({}, "2027-01-10"));
assert.ok(isNew({ new: true }, "2030-01-01") && !isNew({ new: false, added: "2020-01-01" }, "2030-01-01"));
assert.ok(isLive(fa3, "2027-02-01") && !isLive({ ...fa3, from: "2027-01-11" }, "2027-01-10") && !isLive({ title: "x" }, "2027-01-10"));
assert.ok(isLive({ route: "apblueprint1" }, "2027-01-10") && isLive({ tile: "fa3" }, "2027-01-10"));
assert.equal(titleOf(fa3, "te"), "FA3 మోడల్ పేపర్ 1");
assert.equal(titleOf({ title: "Only English" }, "te"), "Only English");
assert.deepEqual(sectionsOf([{ title: "a" }, { title: "b", section: "S" }, { title: "c" }]).map((s) => [s.name, s.items.length]), [["", 2], ["S", 1]]);

// Every goal and subject has its words in both languages.
for (const lang of ["en", "te"]) for (const key of [...GOALS, ...GOALS.map((x) => `${x}Hint`)]) assert.ok(TEXT[lang][key], `${lang}.${key}`);
assert.deepEqual(Object.keys(TEXT.te).sort(), Object.keys(TEXT.en).sort());
assert.equal(new Set(SUBJECTS.map((s) => s.key)).size, 7);
console.log("ssc27Data: all checks passed");
