import React from "react";
import { Pressable, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { goalIdForJob } from "./commonPractice";
import { JOBS } from "./jobsCatalog";
import { JOB_EXAMS } from "./jobsData";
import useJobStore from "./useJobStore";

// The student's target job: the one they picked, or the job of their first goal from before this existed.
export function useTargetJob() {
  const { targetJobId, goals } = useJobStore();
  const firstGoalExam = JOB_EXAMS.find((exam) => goals[exam.id]);
  const job =
    JOBS.find((item) => item.id === targetJobId) ||
    (firstGoalExam ? JOBS.find((item) => item.examId === firstGoalExam.id) : null) ||
    null;
  const exam = job?.examId ? JOB_EXAMS.find((item) => item.id === job.examId) : null;
  const goalId = job ? goalIdForJob(job) : null;
  return { job, exam, goalId, goal: goalId ? goals[goalId] : null, picked: Boolean(job && job.id === targetJobId) };
}

export const openJob = (navigation, job, stateBoard) =>
  job.examId
    ? navigation.navigate("JobDetailScreen", { examId: job.examId, stateBoard })
    : navigation.navigate("JobInfoScreen", { jobId: job.id, stateBoard });

export function TargetJobButton({ job, exam, t }) {
  const { targetJobId, setTargetJob } = useJobStore();
  if (!job) return null;
  if (targetJobId === job.id) {
    return (
      <View className="mb-4 min-h-[48px] flex-row items-center rounded-[16px] bg-sg-bg2 px-4">
        <Ionicons name="star" size={18} color="#B7791F" />
        <Text className="ml-2 flex-1 text-[15px] font-sg-bold text-sg-text">{t("This is your target job")}</Text>
      </View>
    );
  }
  return (
    <Pressable
      // The target job also becomes a goal, so its quiz and mock results are kept:
      // under its exam when it has a verified exam page, otherwise under the job itself.
      onPress={() => setTargetJob(job.id, goalIdForJob(job))}
      accessibilityRole="button"
      className="mb-4 min-h-[52px] flex-row items-center justify-center rounded-[16px] border border-sg-border bg-sg-surface px-4 active:bg-sg-bg2"
    >
      <Ionicons name="star-outline" size={18} color="#B7791F" />
      <Text className="ml-2 text-[15px] font-sg-bold text-sg-text">{t(targetJobId ? "Make this my target job instead" : "Make this my target job")}</Text>
    </Pressable>
  );
}
