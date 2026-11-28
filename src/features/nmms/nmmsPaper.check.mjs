// Run: node src/features/nmms/nmmsPaper.check.mjs
import assert from "node:assert/strict";
import { SETS, TEXT, buildNmmsPaper, formatDay, guide, isPaperReady, onlyPart, paperLanguages, scoreParts, testStatus, translator } from "./nmmsPaper.js";
import { formatClock, scorePaper } from "../jobs/mockTest.js";

const question = (id, section, topic, te = true) => ({
  id,
  section,
  topic,
  answer: 1,
  verification_status: "approved",
  en: { question: `Q${id}`, options: [`a${id}`, `b${id}`, `c${id}`, `d${id}`] },
  ...(te ? { te: { question: `ప్ర${id}`, options: [`అ${id}`, `ఆ${id}`, `ఇ${id}`, `ఈ${id}`] } } : {}),
});
const name = (en, te) => ({ en, te });
// A small booklet in the real shape: Part I two MAT blocks, Part II two subjects.
const source = {
  id: "t1",
  title: "Practice Test 1",
  parts: [
    { id: "I", minutes: 90, name: name("Part I: Mental Ability Test", "భాగం I: మానసిక సామర్థ్య పరీక్ష") },
    { id: "II", minutes: 90, name: name("Part II: Scholastic Aptitude Test", "భాగం II: విద్యా సామర్థ్య పరీక్ష") },
  ],
  sections: [
    { id: "series", part: "I", name: name("Number series", "సంఖ్యా శ్రేణులు"), directions: name("Find the missing number.", "లోపించిన సంఖ్య కనుక్కోండి.") },
    { id: "analogy", part: "I", name: name("Analogy", "సాదృశ్యం") },
    { id: "physics", part: "II", name: name("Physics", "భౌతిక శాస్త్రం") },
    { id: "history", part: "II", name: name("History", "చరిత్ర") },
  ],
  questions: [
    // Out of order on purpose: the booklet follows sections, not file order.
    ...Array.from({ length: 4 }, (_, at) => question(`p${at}`, "physics", "Light")),
    ...Array.from({ length: 6 }, (_, at) => question(`s${at}`, "series", "Number series")),
    ...Array.from({ length: 4 }, (_, at) => question(`a${at}`, "analogy", "Analogy")),
    ...Array.from({ length: 2 }, (_, at) => question(`h${at}`, "history", "Mughals")),
  ],
};
const ids = (paper) => paper.questions.map((q) => q.id).join();

// Booklet order: Part I sections then Part II, each part knows its range and timer.
const a = buildNmmsPaper(source, "A", "en");
assert.deepEqual(a.questions.map((q) => q.section).filter((s, at, all) => s !== all[at - 1]), ["series", "analogy", "physics", "history"]);
assert.deepEqual(a.parts.map((p) => [p.id, p.first, p.count, p.minutes]), [["I", 0, 10, 90], ["II", 10, 6, 90]]);
assert.deepEqual(a.sections.map((s) => [s.id, s.first, s.count]), [["series", 0, 6], ["analogy", 6, 4], ["physics", 10, 4], ["history", 14, 2]]);
assert.equal(a.sections[0].directions, "Find the missing number.");
assert.equal(a.sections[1].directions, "");

// Sets: same set same order on every phone; 4 different orders; questions never leave their section.
for (const set of SETS) assert.equal(ids(buildNmmsPaper(source, set, "en")), ids(buildNmmsPaper(source, set, "en")));
assert.equal(new Set(SETS.map((set) => ids(buildNmmsPaper(source, set, "en")))).size, 4);
const c = buildNmmsPaper(source, "C", "en");
assert.ok(c.questions.slice(0, 6).every((q) => q.section === "series"));
assert.ok(c.questions.slice(10).every((q) => q.section === "physics" || q.section === "history"));

// Language: everything follows the chosen language, answer index points at the same option.
const te = buildNmmsPaper(source, "B", "te");
assert.equal(te.questions.find((q) => q.id === "s0").answer, "ఆs0");
assert.equal(te.parts[0].name, "భాగం I: మానసిక సామర్థ్య పరీక్ష");
assert.equal(te.sections[2].name, "భౌతిక శాస్త్రం");
assert.deepEqual(paperLanguages(source).map((l) => l.key), ["en", "te"]);
assert.deepEqual(paperLanguages({ ...source, questions: [...source.questions, question("x", "series", "Number series", false)] }).map((l) => l.key), ["en"]);
// A figure question has no text, only its options: it must not hide the language.
const figure = { ...question("f", "series", "Figures"), image: "figs/f.png", en: { question: "", options: ["1", "2", "3", "4"] }, te: { question: "", options: ["1", "2", "3", "4"] } };
assert.deepEqual(paperLanguages({ ...source, questions: [...source.questions, figure] }).map((l) => l.key), ["en", "te"]);

// Ready only when every question is checked and placed in a known section.
assert.equal(isPaperReady(source), true);
assert.equal(isPaperReady({ ...source, questions: [...source.questions, { ...question("y", "series", "x"), verification_status: "draft" }] }), false);
assert.equal(isPaperReady({ ...source, questions: [...source.questions, question("z", "chemistry", "x")] }), false);
assert.equal(isPaperReady({ ...source, parts: [] }), false);
assert.equal(isPaperReady(null), false);

// Scoring: Part I 6/10 right (qualifies at 40%), Part II 1/6 (below 40%), no negative marks.
const answers = {};
for (const q of a.questions) {
  if (q.section === "series" || q.id === "p0") answers[q.id] = q.answer;
  if (q.section === "analogy") answers[q.id] = q.options.find((o) => o !== q.answer);
}
assert.deepEqual(scoreParts(a, answers).map((p) => [p.id, p.score, p.max, p.qualified]), [["I", 6, 10, true], ["II", 1, 6, false]]);
const total = scorePaper(a, answers);
assert.equal(total.score, 7);
assert.equal(total.max, 16);
assert.deepEqual(total.chapters.map((ch) => [ch.chapter, ch.correct, ch.total]), [["Analogy", 0, 4], ["Mughals", 0, 2], ["Light", 1, 4], ["Number series", 6, 6]]);

// Card dates.
assert.equal(testStatus({ id: "t" }, "2026-12-01"), "soon");
assert.equal(testStatus({ opensOn: "2026-12-06" }, "2026-12-05"), "locked");
assert.equal(testStatus({ opensOn: "2026-12-06" }, "2026-12-06"), "open");
assert.equal(formatDay("2026-12-06"), "6 Dec 2026");

// Clock: 90-minute parts read 1:30:00, short tests mm:ss.
assert.equal(formatClock(90 * 60000), "1:30:00");
assert.equal(formatClock(59 * 60000 + 59000), "59:59");

// Booklet numbers and section ranges follow the paper.
assert.deepEqual(a.questions.map((q) => q.number), Array.from({ length: 16 }, (_, at) => at + 1));
assert.deepEqual(a.sections.map((s) => s.from), [1, 7, 11, 15]);

// "Part II only": its own paper, positions restart at 0 but numbers stay 11–16 (91–180 in the real booklet).
const two = onlyPart(a, "II");
assert.deepEqual(two.parts.map((p) => [p.id, p.first, p.count]), [["II", 0, 6]]);
assert.deepEqual(two.sections.map((s) => [s.id, s.first, s.from]), [["physics", 0, 11], ["history", 4, 15]]);
assert.deepEqual(two.questions.map((q) => q.number), [11, 12, 13, 14, 15, 16]);
assert.equal(scorePaper(two, answers).max, 6);
assert.deepEqual(scoreParts(two, answers).map((p) => [p.id, p.score]), [["II", 1]]);
const one = onlyPart(a, "I");
assert.equal(one.questions.length, 10);
assert.equal(one.questions[0].number, 1);

// Explanations come through in the chosen language when the data has them.
const withWhy = { ...source, questions: source.questions.map((q) => (q.id === "s0" ? { ...q, en: { ...q.en, explanation: "Add 2 each time." } } : q)) };
assert.equal(buildNmmsPaper(withWhy, "A", "en").questions.find((q) => q.id === "s0").explanation, "Add 2 each time.");
assert.equal(buildNmmsPaper(withWhy, "A", "te").questions.find((q) => q.id === "s0").explanation, "");

// The guide: 9 steps in each language, numbers filled in from the paper, nothing left as a raw {placeholder}.
for (const lang of ["en", "te"]) {
  const steps = guide(lang, buildNmmsPaper(source, "A", lang));
  assert.equal(steps.length, 9);
  assert.ok(steps.every((step) => step.title && !/\{\w+\}/.test(step.title + step.body + (step.after || ""))));
}
assert.ok(guide("te", te)[0].body.includes("16 ప్రశ్నలు, 3 గంటలు"));
assert.ok(guide("en", a)[0].body.includes("Part I / Part II (10 questions, 90 minutes)"));
assert.deepEqual(Object.keys(TEXT.te).sort(), Object.keys(TEXT.en).sort());
assert.equal(translator("te")("start", { part: "భాగం I" }), "భాగం I ప్రారంభించండి");
assert.equal(translator("te")("greeting", { name: "Siddiq" }), "Siddiq గారు, పరీక్ష ప్రారంభించే ముందు చదవండి");
assert.equal(translator("en")("sectionInfo", { from: 21, to: 30, answered: 3, count: 10 }), "Q. 21–30 · 3/10 answered");
assert.equal(translator("te")("no-such-key"), "no-such-key");

console.log("nmmsPaper: all checks passed");
