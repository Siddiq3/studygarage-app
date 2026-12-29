// Fresher and experienced jobs from companies' own job boards (tech-jobs.json in the Api repo, rebuilt daily).
// No imports, so techJobs.check.mjs can run it in Node.
const SCHEMA = 1;

export const TECH_FIELDS = [
  { id: "software", label: "Software", icon: "code-slash", color: "#0F6E78" },
  { id: "data", label: "Data and AI", icon: "analytics", color: "#6B4E9B" },
  { id: "testing", label: "Testing", icon: "bug", color: "#8C2F4B" },
  { id: "support", label: "IT support", icon: "headset", color: "#2B6A8F" },
  { id: "business", label: "Business and HR", icon: "briefcase", color: "#8F5E00" },
];

// Only these are ever shown. A job that does not fit the student gets null and stays out of the list.
export const TECH_STATUS = { FITS: "fits", CHECK_FINAL: "check_final", NOT_STATED: "not_stated" };
const ORDER = Object.values(TECH_STATUS);

const isText = (value) => typeof value === "string" && value.trim().length > 0;
const isDate = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value || "");
// Opened from the app, so only https links are allowed.
const isSafeLink = (url) => /^https:\/\/[^\s]+$/.test(url || "");
const textList = (value) => (Array.isArray(value) ? value.filter(isText) : []);

const isValidJob = (job) =>
  isText(job?.id) && isText(job?.company) && isText(job?.title) && ["job", "internship"].includes(job?.type) &&
  TECH_FIELDS.some((field) => field.id === job?.field) && textList(job?.locations).length > 0 && isDate(job?.postedOn) && isSafeLink(job?.link) &&
  Number.isInteger(job.minYears) && (job.maxYears == null || Number.isInteger(job.maxYears)) &&
  (job.lastDate == null || isDate(job.lastDate));

const cleanJob = (job) => ({
  ...job,
  locations: textList(job.locations),
  courses: textList(job.courses),
  batch: Array.isArray(job.batch) ? job.batch.filter(Number.isInteger) : [],
  asks: isText(job.asks) ? job.asks : null,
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
const TECH_COURSES = ["bca", "mca"];
const BUSINESS_COURSES = ["mba", "bba", "bcom", "ba"];

// The kind of work a course leads to, or null for courses such as B.Tech Civil where no kind can be assumed.
const ownField = ({ course, branch }) => {
  if (TECH_COURSES.includes(course) || (course === "btech" && [...CS_BRANCHES, "ece"].includes(branch)) || (course === "bsc" && branch === "cs")) return "tech";
  return BUSINESS_COURSES.includes(course) ? "business" : null;
};
const fieldGroup = (job) => (job.field === "business" ? "business" : "tech");

// true: the posting names this course. null: it names no course at all. false: anything else.
const courseFits = (job, { course, branch }) => {
  if (!job.courses.length) return job.asks ? false : null;
  if (job.courses.includes("any")) return true;
  if (!job.courses.includes(course)) return false;
  if (job.csOnly && course === "btech") return CS_BRANCHES.includes(branch);
  if (job.csOnly && course === "bsc") return branch === "cs";
  return true;
};

// Work experience counts only after the course is finished. 0 is a fresher.
export const yearsOf = (profile) => (profile?.stage === "completed" ? profile.experience || 0 : 0);

// "5+ years" has no upper end, but a person with 12 years is not who it is for.
const OPEN_RANGE = 4;
const yearsFit = (job, profile) => {
  const years = yearsOf(profile);
  if (job.type === "internship") return years === 0;
  return years >= job.minYears && years <= (job.maxYears ?? job.minYears + OPEN_RANGE);
};

// Every rule must pass: experience, course, passing year, and the student's own kind of work when no course is named.
export const matchTechJob = (job, profile) => {
  if (!profile || profile.course === "inter" || !yearsFit(job, profile)) return null;
  // Full-time work starts after the course, so first and second years see internships only.
  if (profile.stage === "early" && job.type === "job") return null;
  if (job.batch.length && profile.passYear && !job.batch.includes(profile.passYear)) return null;
  const fits = courseFits(job, profile);
  if (fits === false) return null;
  if (fits === null) return ownField(profile) === fieldGroup(job) ? TECH_STATUS.NOT_STATED : null;
  const batchKnown = job.batch.length > 0 && Boolean(profile.passYear);
  // A posting that does not name the batch may want graduates only.
  return profile.stage === "final" && job.type === "job" && !batchKnown ? TECH_STATUS.CHECK_FINAL : TECH_STATUS.FITS;
};

// Best match first, then the student's own kind of work, then newest. Openings past their last date go away even on an old offline copy.
export const listTechJobs = (jobs, profile, today) => {
  const own = profile ? ownField(profile) : null;
  const order = ({ job }) => (own && fieldGroup(job) !== own ? 1 : 0);
  return jobs
    .filter((job) => !job.lastDate || job.lastDate >= today)
    .map((job) => ({ job, status: matchTechJob(job, profile) }))
    .filter(({ status }) => status)
    .sort((a, b) => order(a) - order(b) || ORDER.indexOf(a.status) - ORDER.indexOf(b.status) || b.job.postedOn.localeCompare(a.job.postedOn));
};

export const programsFor = (programs, profile) =>
  programs.filter((item) => !profile || !item.courses.length || item.courses.includes(profile.course) || ["masters", "other"].includes(profile.course));
