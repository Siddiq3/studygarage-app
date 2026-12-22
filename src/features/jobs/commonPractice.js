import { useEffect, useState } from "react";
import { buildJobsIndexUrl } from "../../utils/quizDataUrl";
import { JOB_EXAMS } from "./jobsData";

// Jobs without their own exam page practise from the published banks of these exams.
// Their maths, reasoning, English and general awareness topics are common to most recruitment exams.
// The AP Police SI bank adds clocks, calendars and reasoning types (blood relations, directions, ranking,
// seating, data sufficiency, symbols) that the other banks do not have, so every job gets them.
const SOURCES = ["ssc-cgl", "ibps-po", "ssc-je", "ap-police-si", "ap-police-pc"];
// A chapter is taken from the first bank that has it. A job's own banks go first, so AP Police students get
// questions written for their exam (ap-police-pc is the Constable bank; until it is published it is skipped).
const OWN_SOURCES = { "ap-police": ["ap-police-si", "ap-police-pc"] };
const sourcesFor = (job) => {
  const own = OWN_SOURCES[job?.id] || [];
  return [...own, ...SOURCES.filter((examId) => !own.includes(examId))];
};

// Exams name the same subject differently. Engineering subjects are left out: they belong to one branch.
const GROUPS = {
  "Quantitative Aptitude": "Maths",
  "General Intelligence and Reasoning": "Reasoning",
  "Reasoning Ability": "Reasoning",
  "English Comprehension": "English",
  "English Language": "English",
  "General Awareness": "General awareness",
  "Data Analysis and Interpretation": "Maths",
  "General, Economy and Banking Awareness": "General awareness",
  Arithmetic: "Maths",
  "Reasoning and Mental Ability": "Reasoning",
};
// Engineering subjects come from the SSC JE bank and are shown only to engineering jobs.
const ENGINEERING_GROUPS = {
  "Civil Engineering": "Civil engineering",
  "Electrical Engineering": "Electrical engineering",
  "Mechanical Engineering": "Mechanical engineering",
};
const ENGINEERING_JOBS = ["rrb-je", "rrb-alp-tech", "ap-power-aee", "ap-power-other", "tg-power", "ka-power", "ceptam", "isro-sc", "gate"];
const isEngineeringJob = (job) => job?.category === "engineering" || ENGINEERING_JOBS.includes(job?.id);
// State general knowledge comes from that state's Group 2 bank and is shown only for jobs in that state.
const STATE_SOURCES = [
  { examId: "appsc-group2", state: "Andhra Pradesh", group: "Andhra Pradesh general knowledge" },
  { examId: "tgpsc-group2", state: "Telangana", group: "Telangana general knowledge" },
];
export const COMMON_GROUPS = [
  ...STATE_SOURCES.map((source) => source.group),
  "Maths",
  "Reasoning",
  "English",
  "General awareness",
  ...Object.values(ENGINEERING_GROUPS),
];
const stateSourcesFor = (job) => STATE_SOURCES.filter((source) => job?.states?.includes(source.state));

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

// Every common topic once, with the exam whose files hold its questions, then the job's state topics.
export const loadCommonTopics = async (job) => {
  const states = stateSourcesFor(job);
  const sources = sourcesFor(job);
  const [lists, stateLists] = await Promise.all([
    Promise.all(sources.map(fetchIndex)),
    Promise.all(states.map((source) => fetchIndex(source.examId))),
  ]);
  const seen = new Set();
  const topics = [];
  stateLists.forEach((list, at) => {
    for (const topic of list) topics.push({ ...topic, group: states[at].group, examId: states[at].examId });
  });
  const engineering = isEngineeringJob(job);
  lists.forEach((list, at) => {
    for (const topic of list) {
      const group = GROUPS[topic.subject] || (engineering ? ENGINEERING_GROUPS[topic.subject] : undefined);
      const id = `${group}|${topic.chapter}`;
      if (!group || seen.has(id)) continue;
      seen.add(id);
      topics.push({ ...topic, group, examId: sources[at] });
    }
  });
  return topics;
};

// Cached per state mix, since jobs in different states get different topics.
const cache = {};
const cacheKey = (job) =>
  [...stateSourcesFor(job).map((source) => source.examId), isEngineeringJob(job) ? "engineering" : "", ...(OWN_SOURCES[job?.id] || [])]
    .filter(Boolean)
    .join(",") || "none";
export function useCommonTopics(job) {
  const key = cacheKey(job);
  const [loaded, setLoaded] = useState(() => ({ key, topics: cache[key] || null }));
  useEffect(() => {
    if (cache[key]) {
      setLoaded({ key, topics: cache[key] });
      return undefined;
    }
    let active = true;
    loadCommonTopics(job).then((list) => {
      // An empty list may be a network failure, so it is not kept.
      if (list.length) cache[key] = list;
      if (active) setLoaded({ key, topics: list });
    });
    return () => {
      active = false;
    };
    // The key holds everything about the job that changes the topics.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return loaded.key === key ? loaded.topics : null;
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
