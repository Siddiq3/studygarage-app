// Run: node src/features/jobs/techJobs.check.mjs [path to tech-jobs.json]
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { isNew, isOpenToMe, listTechJobs, matchTechJob, programsFor, readTechJobs, TECH_STATUS as S } from "./techJobs.js";

const job = (over) => ({ id: "a", company: "Acme", title: "Engineer", type: "job", field: "software", locations: ["Hyderabad"], courses: [], csOnly: false, flexible: false, batch: [], postedOn: "2026-12-20", lastDate: null, link: "https://a.in/1", ...over });
const me = (course, stage, extra) => ({ course, stage, ...extra });

// One bad entry is dropped, and a file from a newer app version is refused.
const read = readTechJobs({ schema: 1, updatedOn: "2026-12-29", jobs: [job(), job({ link: "http://a.in" }), job({ field: "x" }), job({ locations: [] }), null], programs: [{ company: "A", name: "B", link: "javascript:x" }] });
assert.deepEqual([read.jobs.length, read.programs.length], [1, 0]);
assert.equal(readTechJobs({ schema: 2, jobs: [] }), null);

const cs = job({ courses: ["btech", "mca"], csOnly: true });
assert.equal(matchTechJob(cs, me("btech", "completed", { branch: "cse" })), S.FITS);
assert.equal(matchTechJob(cs, me("mca", "completed")), S.FITS);
assert.equal(matchTechJob(cs, me("btech", "completed", { branch: "civil" })), S.CHECK_COURSE);
assert.equal(matchTechJob(cs, me("mba", "completed")), S.OTHER_COURSE);
assert.equal(matchTechJob(cs, me("masters", "completed")), S.CHECK_COURSE);
assert.equal(matchTechJob(job({ courses: ["btech"], flexible: true }), me("bcom", "completed")), S.CHECK_COURSE);
assert.equal(matchTechJob(job({ courses: ["mba"] }), me("mba", "completed")), S.FITS);
assert.equal(matchTechJob(job({ courses: ["any"] }), me("ba", "completed")), S.FITS);
// Nothing stated is never shown as a match.
assert.equal(matchTechJob(job(), me("btech", "completed", { branch: "cse" })), S.CHECK_COURSE);
assert.equal(matchTechJob(job({ courses: ["any"] }), null), S.CHECK_COURSE);

const batch = job({ courses: ["any"], batch: [2027] });
assert.equal(matchTechJob(batch, me("bca", "final", { passYear: 2027 })), S.FITS);
assert.equal(matchTechJob(batch, me("bca", "completed", { passYear: 2025 })), S.OTHER_BATCH);
assert.equal(matchTechJob(batch, me("bca", "final")), S.CHECK_FINAL);
assert.equal(matchTechJob(job({ courses: ["any"] }), me("bca", "early")), S.LATER);
assert.equal(matchTechJob(job({ courses: ["any"], type: "internship" }), me("bca", "early")), S.FITS);
assert.ok(isOpenToMe(S.LATER) && !isOpenToMe(S.OTHER_BATCH));

const list = listTechJobs([job({ id: "old", lastDate: "2026-12-01" }), job({ id: "check" }), job({ id: "fit", courses: ["any"], postedOn: "2026-11-01" })], me("bca", "completed"), "2026-12-29");
assert.deepEqual(list.map((item) => item.job.id), ["fit", "check"]);
const fields = [job({ id: "hr", field: "business", courses: ["any"], postedOn: "2026-12-28" }), job({ id: "sw", courses: ["any"] })];
assert.equal(listTechJobs(fields, me("mca", "completed"), "2026-12-29")[0].job.id, "sw");
assert.equal(listTechJobs(fields, me("mba", "completed"), "2026-12-29")[0].job.id, "hr");
assert.ok(isNew(job({ postedOn: "2026-12-25" }), "2026-12-29") && !isNew(job(), "2026-12-29"));
assert.deepEqual(programsFor([{ courses: ["mba"] }, { courses: [] }], me("bca", "final")).length, 1);

if (process.argv[2]) {
  const data = JSON.parse(readFileSync(process.argv[2], "utf8"));
  const real = readTechJobs(data);
  assert.deepEqual([real.jobs.length, real.programs.length], [data.jobs.length, data.programs.length]);
  for (const profile of [me("btech", "final", { branch: "cse", passYear: 2027 }), me("mca", "completed", { passYear: 2026 }), me("mba", "final", { passYear: 2027 }), me("bcom", "completed", { passYear: 2026 })]) {
    const rows = listTechJobs(real.jobs, profile, data.updatedOn);
    console.log(profile.course, rows.reduce((sum, { status }) => ({ ...sum, [status]: (sum[status] || 0) + 1 }), {}));
  }
}
console.log("tech jobs checks passed");
