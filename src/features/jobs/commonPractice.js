import { useEffect, useState } from "react";
import { buildJobsIndexUrl } from "../../utils/quizDataUrl";
import { JOB_EXAMS } from "./jobsData";

// Jobs without their own exam page practise from the published banks of these exams.
// Their maths, reasoning, English and general awareness topics are common to most recruitment exams.
const SOURCES = ["ssc-cgl", "ibps-po", "ssc-je"];

// Exams name the same subject differently. Engineering subjects are left out: they belong to one branch.
const GROUPS = {
  "Quantitative Aptitude": "Maths",
  "General Intelligence and Reasoning": "Reasoning",
  "Reasoning Ability": "Reasoning",
  "English Comprehension": "English",
  "English Language": "English",
  "General Awareness": "General awareness",
};
export const COMMON_GROUPS = ["Maths", "Reasoning", "English", "General awareness"];

// The goal a job's results are saved under: its exam when it has a verified exam page, otherwise the job itself.
export const goalIdForJob = (job) => {
  const exam = job?.examId ? JOB_EXAMS.find((item) => item.id === job.examId) : null;
  return exam?.verified ? exam.id : `job:${job.id}`;
};

const fetchIndex = (examId) =>
  fetch(buildJobsIndexUrl(examId))
    .then((response) => (response.ok ? response.json() : { results: [] }))
    .then((data) => (Array.isArray(data?.results) ? data.results : []))
    .catch(() => []);

// Every common topic once, with the exam whose files hold its questions.
export const loadCommonTopics = async () => {
  const lists = await Promise.all(SOURCES.map(fetchIndex));
  const seen = new Set();
  const topics = [];
  lists.forEach((list, at) => {
    for (const topic of list) {
      const group = GROUPS[topic.subject];
      const id = `${group}|${topic.chapter}`;
      if (!group || seen.has(id)) continue;
      seen.add(id);
      topics.push({ ...topic, group, examId: SOURCES[at] });
    }
  });
  return topics;
};

let cache = null;
export function useCommonTopics() {
  const [topics, setTopics] = useState(cache);
  useEffect(() => {
    if (cache) return undefined;
    let active = true;
    loadCommonTopics().then((list) => {
      // An empty list may be a network failure, so it is not kept.
      if (list.length) cache = list;
      if (active) setTopics(list);
    });
    return () => {
      active = false;
    };
  }, []);
  return topics;
}

export const startCommonQuiz = (navigation, topic, goalId, stateBoard) =>
  navigation.navigate("Quiz", {
    stateBoard,
    subject: topic.subject,
    chapter: topic.chapter,
    chapterSlug: topic.slug,
    chapterFile: topic.file,
    jobExamId: topic.examId,
    recordAs: goalId,
  });
