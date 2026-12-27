// A mock test paper follows the exam's official blueprint and is fixed once built,
// so the questions cannot change during an attempt.
import { orderFreshFirst } from "../../services/quiz/freshQuestions.js";

export const shuffle = (items, random) => {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1));
    [copy[index], copy[swap]] = [copy[swap], copy[index]];
  }
  return copy;
};

// topicsBySubject: { [subject]: [[questions of one topic], ...] }, as published by bank_tool.py.
// Returns null when any section has too few checked questions: a short paper is not the real pattern.
// seenIds (oldest first): questions from the student's earlier papers, used last within each topic.
export const buildPaper = (test, topicsBySubject, random = Math.random, seenIds = []) => {
  const questions = [];
  for (const section of test.sections) {
    const topics = (topicsBySubject[section.subject] || [])
      .map((list) =>
        orderFreshFirst(list.filter((q) => q.verification_status === "approved"), seenIds, (q) => [q.id], random)
      )
      .filter((list) => list.length);
    const picked = [];
    // One question from each topic per round, so the paper covers the syllabus instead of one topic.
    for (let round = 0; picked.length < section.count && topics.some((list) => list.length > round); round += 1) {
      for (const list of shuffle(topics, random)) {
        if (list[round] && picked.length < section.count) picked.push(list[round]);
      }
    }
    if (picked.length < section.count) return null;
    picked.forEach((q) =>
      questions.push({
        id: q.id,
        section: section.subject,
        chapter: q.chapter,
        question: q.question,
        options: shuffle([q.correct_answer, ...q.incorrect_answers], random),
        answer: q.correct_answer,
        explanation: q.explanation,
      })
    );
  }
  return { testId: test.id, title: test.title, minutes: test.minutes, marks: test.marks, negative: test.negative, sections: test.sections, questions };
};

const round2 = (value) => Math.round(value * 100) / 100;
const WEAK_BELOW = 0.6;

// answers: { [questionId]: chosen option text }. Unanswered questions score zero.
export const scorePaper = (paper, answers) => {
  const sections = new Map();
  const chapters = new Map();
  const totals = { correct: 0, wrong: 0, skipped: 0 };

  for (const q of paper.questions) {
    const given = answers[q.id];
    const result = given == null ? "skipped" : given === q.answer ? "correct" : "wrong";
    totals[result] += 1;
    if (!sections.has(q.section)) sections.set(q.section, { subject: q.section, correct: 0, wrong: 0, skipped: 0, total: 0 });
    const section = sections.get(q.section);
    section[result] += 1;
    section.total += 1;
    const key = `${q.section}|${q.chapter}`;
    if (!chapters.has(key)) chapters.set(key, { subject: q.section, chapter: q.chapter, correct: 0, total: 0 });
    const chapter = chapters.get(key);
    chapter.correct += result === "correct" ? 1 : 0;
    chapter.total += 1;
  }

  const score = (counts) => round2(counts.correct * paper.marks - counts.wrong * paper.negative);
  return {
    ...totals,
    score: score(totals),
    max: paper.questions.length * paper.marks,
    sections: [...sections.values()].map((section) => ({ ...section, score: score(section), max: section.total * paper.marks })),
    // Every topic, weakest first, for the strong/weak report.
    chapters: [...chapters.values()].sort((a, b) => a.correct / a.total - b.correct / b.total),
    // Skipped questions count against a topic: the student could not answer them.
    weakChapters: [...chapters.values()]
      .filter((chapter) => chapter.correct / chapter.total < WEAK_BELOW)
      .sort((a, b) => a.correct / a.total - b.correct / b.total)
      .slice(0, 3),
  };
};

export const formatClock = (ms) => {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  const pad = (value) => String(value).padStart(2, "0");
  const hours = Math.floor(seconds / 3600);
  const clock = `${pad(Math.floor(seconds / 60) % 60)}:${pad(seconds % 60)}`;
  // Hours only when needed: a 3-hour NMMS paper reads 2:59:59, a 60-minute paper 59:59.
  return hours ? `${hours}:${clock}` : clock;
};
