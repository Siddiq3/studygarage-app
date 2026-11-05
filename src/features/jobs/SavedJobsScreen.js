import React from "react";
import ScreenHeader from "../../design-system/components/ScreenHeader";
import SGEmptyState from "../../design-system/components/SGEmptyState";
import useCareerLanguage from "../career/careerI18n";
import { CareerPage, useCareerInterstitial } from "../career/careerUi";
import { checkJob } from "./eligibility";
import { openJob } from "./CoursesScreen";
import { JOBS } from "./jobsCatalog";
import { JOB_EXAMS } from "./jobsData";
import JobRow from "./JobRow";
import useJobStore from "./useJobStore";

export default function SavedJobsScreen({ navigation, route }) {
  const { stateBoard } = route?.params || {};
  const { t } = useCareerLanguage(stateBoard);
  const { ready, profile, saved } = useJobStore();
  const showAd = useCareerInterstitial();
  // An id the catalog no longer has stays saved, hidden, in case jobs-data.json brings it back.
  const savedJobs = saved.map((id) => JOBS.find((job) => job.id === id)).filter(Boolean);

  return (
    <CareerPage>
      <ScreenHeader tone="teal" icon="bookmark" title={t("Saved jobs")} subtitle={t("Jobs you saved to apply for later.")} />
      {ready && !savedJobs.length ? (
        <SGEmptyState title={t("No saved jobs yet")} subtitle={t("Tap the bookmark on any job to save it here.")} />
      ) : null}
      {savedJobs.map((job) => (
        <JobRow
          key={job.id}
          job={job}
          result={checkJob(job, profile, JOB_EXAMS.find((exam) => exam.id === job.examId))}
          t={t}
          onPress={() => {
            showAd();
            openJob(navigation, job, stateBoard);
          }}
        />
      ))}
    </CareerPage>
  );
}
