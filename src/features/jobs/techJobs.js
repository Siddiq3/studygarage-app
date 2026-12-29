// Fresher jobs and internships from companies' own job boards (tech-jobs.json in the Api repo, rebuilt daily).
// No imports, so techJobs.check.mjs can run it in Node.
const SCHEMA = 1;

export const TECH_FIELDS = [
  { id: "software", label: "Software", icon: "code-slash", color: "#0F6E78" },
  { id: "data", label: "Data and AI", icon: "analytics", color: "#6B4E9B" },
  { id: "testing", label: "Testing", icon: "bug", color: "#8C2F4B" },
  { id: "support", label: "IT support", icon: "headset", color: "#2B6A8F" },
  { id: "business", label: "Business and HR", icon: "briefcase", color: "#8F5E00" },
];

export const TECH_STATUS = {
  FITS: "fits",
  CHECK_FINAL: "check_final",
  CHECK_COURSE: "check_course",
  LATER: "later",
  OTHER_BATCH: "other_batch",
  OTHER_COURSE: "other_course",
};
const ORDER = Object.values(TECH_STATUS);
// Everything after LATER is ruled out by the posting itself, so it sits behind "not for you".
export const isOpenToMe = (status) => status !== TECH_STATUS.OTHER_BATCH && status !== TECH_STATUS.OTHER_COURSE;

const isText = (value) => typeof value === "string" && value.trim().length > 0;
const isDate = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value || "");
// Opened from the app, so only https links are allowed.
const isSafeLink = (url) => /^https:\/\/[^\s]+$/.test(url || "");
const textList = (value) => (Array.isArray(value) ? value.filter(isText) : []);

const isValidJob = (job) =>
  isText(job?.id) && isText(job?.company) && isText(job?.title) && ["job", "internship"].includes(job?.type) &&
  TECH_FIELDS.some((field) => field.id === job?.field) && textList(job?.locations).length > 0 && isDate(job?.postedOn) && isSafeLink(job?.link) &&
  (job.lastDate == null || isDate(job.lastDate));

const cleanJob = (job) => ({
  ...job,
  locations: textList(job.locations),
  courses: textList(job.courses),
  batch: Array.isArray(job.batch) ? job.batch.filter(Number.isInteger) : [],
  asks: isText(job.asks) ? job.asks : null,
  experience: isText(job.experience) ? job.experience : null,
});

const isValidProgram = (item) => isText(item?.company) && isText(item?.name) && isSafeLink(item?.link);

// Returns null for a file the app cannot use. One bad entry is dropped on its own.
export const readTechJobs = (data) => {
  if (data?.schema !== SCHEMA || !Array.isArray(data.jobs)) return null;
  return {
    updatedOn: isDate(data.updatedOn) ? data.updatedOn : null,
    jobs: data.jobs.filter(isValidJob).map(cleanJob),
    programs: (Array.isArray(data.programs) ? data.programs : []).filter(isValidProgram).map((item) => ({ ...item, courses: textList(item.courses) })),
  };
};

export const localDay = (date = new Date()) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
export const daysBetween = (from, to) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86400000);
export const isNew = (job, today) => daysBetween(job.postedOn, today) <= 7;

const CS_BRANCHES = ["cse", "it", "aiml"];

// Does the course the posting names include this student's? true, false, or null when it cannot be told.
const courseFits = (item, profile) => {
  const { course, branch } = profile;
  if (!item.courses.length) return null;
  if (item.courses.includes("any")) return true;
  if (!item.courses.includes(course)) return course === "masters" || course === "other" || item.flexible ? null : false;
  if (item.csOnly && course === "btech" && !CS_BRANCHES.includes(branch)) return null;
  if (item.csOnly && course === "bsc" && branch !== "cs") return null;
  return true;
};

export const matchTechJob = (job, profile) => {
  if (!profile) return TECH_STATUS.CHECK_COURSE;
  if (profile.course === "inter") return TECH_STATUS.OTHER_COURSE;
  const fits = courseFits(job, profile);
  if (fits === false) return TECH_STATUS.OTHER_COURSE;
  const batchKnown = job.batch.length > 0 && Boolean(profile.passYear);
  if (batchKnown && !job.batch.includes(profile.passYear)) return TECH_STATUS.OTHER_BATCH;
  if (profile.stage === "early" && job.type === "job" && !batchKnown) return TECH_STATUS.LATER;
  if (fits === null) return TECH_STATUS.CHECK_COURSE;
  // A posting that does not name the batch may want graduates only.
  if (profile.stage === "final" && job.type === "job" && !batchKnown) return TECH_STATUS.CHECK_FINAL;
  return TECH_STATUS.FITS;
};

// A CSE student looks for software first, an MBA student for business roles.
const BUSINESS_COURSES = ["mba", "bba", "bcom", "ba"];
const wantedFirst = (job, profile) => (profile && (job.field === "business") === BUSINESS_COURSES.includes(profile.course) ? 0 : 1);

// Best match first, then the student's own field, then newest. Openings past their last date go away even on an old offline copy.
export const listTechJobs = (jobs, profile, today) =>
  jobs
    .filter((job) => !job.lastDate || job.lastDate >= today)
    .map((job) => ({ job, status: matchTechJob(job, profile) }))
    .sort((a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status) || wantedFirst(a.job, profile) - wantedFirst(b.job, profile) || b.job.postedOn.localeCompare(a.job.postedOn));

export const programsFor = (programs, profile) =>
  programs.filter((item) => !profile || !item.courses.length || item.courses.includes(profile.course) || ["masters", "other"].includes(profile.course));
