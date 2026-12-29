// Development builds can read a local `bank_tool.py test-fixture` copy instead. Release builds never do.
const DEV_QUIZ_DATA_URL = typeof __DEV__ !== 'undefined' && __DEV__ ? process.env.EXPO_PUBLIC_DEV_QUIZ_DATA_URL : '';
export const QUIZ_DATA_BASE_URL = DEV_QUIZ_DATA_URL || 'https://raw.githubusercontent.com/Siddiq3/QuizData/main/quizdata';

const STATE_BOARD_SLUG_MAP = {
  ap: 'andhra-pradesh',
  andhra: 'andhra-pradesh',
  'andhra-pradesh': 'andhra-pradesh',
  andhrapradesh: 'andhra-pradesh',
  ts: 'telangana',
  tg: 'telangana',
  telangana: 'telangana',
  ka: 'karnataka',
  karnataka: 'karnataka',
};

const toSlug = (value = '') =>
  String(value)
    .trim()
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');

const toClassSlug = (classValue = '') => {
  const normalized = String(classValue).trim().toLowerCase().replace(/\s+/g, '');
  if (!normalized) return '';
  if (normalized.endsWith('class')) return normalized;
  if (/^\d+(st|nd|rd|th)$/.test(normalized)) return `${normalized}class`;
  return toSlug(classValue);
};

const toStateBoardSlug = (stateBoard = '') => {
  const compact = String(stateBoard).trim().toLowerCase().replace(/\s+/g, '');
  const mappedByCompact = STATE_BOARD_SLUG_MAP[compact];
  if (mappedByCompact) return mappedByCompact;

  const slugged = toSlug(stateBoard);
  const mappedBySlug = STATE_BOARD_SLUG_MAP[slugged];
  if (mappedBySlug) return mappedBySlug;

  return slugged;
};

const toChapterFileName = ({ chapter, chapterSlug, chapterFile } = {}) => {
  const fileValue = String(chapterFile || '').trim();
  if (fileValue) {
    return fileValue.endsWith('.json') ? fileValue : `${fileValue}.json`;
  }

  const slugCandidate = toSlug(chapterSlug || chapter);
  if (slugCandidate) {
    return `${slugCandidate}.json`;
  }

  const rawChapter = String(chapterSlug || chapter || '').trim();
  if (!rawChapter) {
    return 'unknown.json';
  }
  return `${encodeURIComponent(rawChapter)}.json`;
};

export const buildQuizSubjectsUrl = ({ stateBoard, classValue }) =>
  `${QUIZ_DATA_BASE_URL}/${toStateBoardSlug(stateBoard)}/${toClassSlug(classValue)}/subjects.json`;

export const buildQuizChaptersUrl = ({ stateBoard, classValue, subject }) =>
  `${QUIZ_DATA_BASE_URL}/${toStateBoardSlug(stateBoard)}/${toClassSlug(classValue)}/${toSlug(subject)}/chapters.json`;

export const buildJobsIndexUrl = (examId) => `${QUIZ_DATA_BASE_URL}/jobs/${examId}/index.json`;

export const buildNmmsUrl = (file) => `${QUIZ_DATA_BASE_URL}/nmms/andhra-pradesh/${file}`;

// Kept outside quizdata/jobs, which bank_tool.py publish replaces in full.
export const buildPrepStartUrl = () => `${QUIZ_DATA_BASE_URL}/careers/prep-start.json`;

// Day-by-day exam plans (DayPlanScreen), beside prep-start.json for the same reason.
export const buildDayPlansUrl = () => `${QUIZ_DATA_BASE_URL}/careers/day-plans.json`;

// Day-plan folders: "ssc100" (SSC 2027), "inter27" (Jr Inter 2027).
export const buildSsc100Url = (file, folder = "ssc100") => `${QUIZ_DATA_BASE_URL}/${folder}/${file}`;

export const buildQuizQuestionsUrl = ({
  stateBoard,
  classValue,
  subject,
  chapter,
  chapterSlug,
  chapterFile,
  jobExamId,
}) =>
  jobExamId
    ? `${QUIZ_DATA_BASE_URL}/jobs/${jobExamId}/${toSlug(subject)}/${toChapterFileName({ chapter, chapterSlug, chapterFile })}`
    : `${QUIZ_DATA_BASE_URL}/${toStateBoardSlug(stateBoard)}/${toClassSlug(classValue)}/${toSlug(subject)}/${toChapterFileName({
    chapter,
    chapterSlug,
    chapterFile,
  })}`;

// Any file in a class folder, e.g. the Daily Challenge's challenge.json and its day files.
export const buildClassFileUrl = ({ stateBoard, classValue }, path) =>
  `${QUIZ_DATA_BASE_URL}/${toStateBoardSlug(stateBoard)}/${toClassSlug(classValue)}/${path}`;

// QuizData's folder names for a student's board and class, e.g. { board: "andhra-pradesh", classSlug: "9thclass" }.
export const audienceSlugs = ({ stateBoard, classValue }) => ({
  board: toStateBoardSlug(stateBoard),
  classSlug: toClassSlug(classValue),
});
