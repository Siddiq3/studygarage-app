// Run: node src/features/jobs/techJobs.check.mjs [path to tech-jobs.json]
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { isNew, listTechJobs, matchTechJob, programsFor, readTechJobs, TECH_STATUS as S } from "./techJobs.js";

const job = (over) => ({ id: "a", company: "Acme", title: "Engineer", type: "job", field: "software", locations: ["Hyderabad"], courses: [], csOnly: false, flexible: false, batch: [], minYears: 0, maxYears: 1, postedOn: "2026-12-20", lastDate: null, link: "https://a.in/1", ...over });
const me = (course, stage, extra) => ({ course, stage, ...extra });

// One bad entry is dropped, and a file from a newer app version is refused.
const read = readTechJobs({ schema: 1, updatedOn: "2026-12-29", jobs: [job(), job({ link: "http://a.in" }), job({ field: "x" }), job({ locations: [] }), job({ minYears: null }), null], programs: [{ company: "A", name: "B", link: "javascript:x" }] });
assert.deepEqual([read.jobs.length, read.programs.length], [1, 0]);
assert.equal(readTechJobs({ schema: 2, jobs: [] }), null);

// Course
const cs = job({ courses: ["btech", "mca"], csOnly: true });
assert.equal(matchTechJob(cs, me("btech", "completed", { branch: "cse" })), S.FITS);
assert.equal(matchTechJob(cs, me("mca", "completed")), S.FITS);
assert.equal(matchTechJob(cs, me("btech", "completed", { branch: "civil" })), null);
assert.equal(matchTechJob(cs, me("mba", "completed")), null);
assert.equal(matchTechJob(job({ courses: ["btech"], flexible: true }), me("bcom", "completed")), null);
assert.equal(matchTechJob(job({ courses: ["any"] }), me("ba", "completed")), S.FITS);
assert.equal(matchTechJob(job({ courses: ["any"] }), null), null);
// No course named: only the student's own kind of work, and said so on the card.
assert.equal(matchTechJob(job(), me("btech", "completed", { branch: "cse" })), S.NOT_STATED);
assert.equal(matchTechJob(job(), me("mba", "completed")), null);
assert.equal(matchTechJob(job({ field: "business" }), me("mba", "completed")), S.NOT_STATED);
assert.equal(matchTechJob(job(), me("btech", "completed", { branch: "civil" })), null);
// It asks for a subject we could not map to a course, so it is not claimed as a match.
assert.equal(matchTechJob(job({ field: "business", asks: "Degree in Law" }), me("mba", "completed")), null);

// Experience
const mid = job({ courses: ["any"], minYears: 3, maxYears: 5 });
assert.equal(matchTechJob(mid, me("bca", "completed", { experience: 4 })), S.FITS);
assert.equal(matchTechJob(mid, me("bca", "completed", { experience: 2 })), null);
assert.equal(matchTechJob(mid, me("bca", "completed", { experience: 6 })), null);
assert.equal(matchTechJob(mid, me("bca", "completed")), null);
const open = job({ courses: ["any"], minYears: 5, maxYears: null });
assert.deepEqual([4, 5, 9, 10].map((experience) => matchTechJob(open, me("bca", "completed", { experience }))), [null, S.FITS, S.FITS, null]);
assert.equal(matchTechJob(mid, me("bca", "final", { experience: 4 })), null);
const intern = job({ courses: ["any"], type: "internship", maxYears: 0 });
assert.equal(matchTechJob(intern, me("bca", "completed", { experience: 2 })), null);

// Passing year and stage
const batch = job({ courses: ["any"], batch: [2027] });
assert.equal(matchTechJob(batch, me("bca", "final", { passYear: 2027 })), S.FITS);
assert.equal(matchTechJob(batch, me("bca", "completed", { passYear: 2025 })), null);
assert.equal(matchTechJob(batch, me("bca", "final")), S.CHECK_FINAL);
assert.equal(matchTechJob(job({ courses: ["any"] }), me("bca", "early")), null);
assert.equal(matchTechJob(intern, me("bca", "early")), S.FITS);

const today = "2026-12-29";
const list = listTechJobs([job({ id: "old", lastDate: "2026-12-01" }), job({ id: "unnamed" }), job({ id: "fit", courses: ["any"], postedOn: "2026-11-01" }), job({ id: "hr", field: "business", courses: ["any"] }), job({ id: "no", courses: ["mba"] })], me("bca", "completed"), today);
assert.deepEqual(list.map((item) => item.job.id), ["fit", "unnamed", "hr"]);
assert.ok(isNew(job({ postedOn: "2026-12-25" }), today) && !isNew(job(), today));
assert.deepEqual(programsFor([{ courses: ["mba"] }, { courses: [] }], me("bca", "final")).length, 1);

if (process.argv[2]) {
  const data = JSON.parse(readFileSync(process.argv[2], "utf8"));
  const real = readTechJobs(data);
  assert.deepEqual([real.jobs.length, real.programs.length], [data.jobs.length, data.programs.length]);
  for (const [course, branch] of [["btech", "cse"], ["btech", "civil"], ["mca"], ["bca"], ["mba"], ["bcom"]]) {
    const counts = [0, 1, 2, 3, 5, 8].map((experience) => `${experience}y ${listTechJobs(real.jobs, me(course, "completed", { branch, experience, passYear: 2026 - experience }), data.updatedOn).length}`);
    console.log(course, branch || "", counts.join(", "));
  }
}
console.log("tech jobs checks passed");
