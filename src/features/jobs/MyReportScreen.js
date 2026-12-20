import React, { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import ScreenHeader from "../../design-system/components/ScreenHeader";
import SGEmptyState from "../../design-system/components/SGEmptyState";
import { buildJobsIndexUrl } from "../../utils/quizDataUrl";
import useCareerLanguage from "../career/careerI18n";
import { CareerPage, GoodToKnow } from "../career/careerUi";
import { goalIdForJob, startCommonQuiz, useCommonTopics } from "./commonPractice";
import { JOBS } from "./jobsCatalog";
import { JOB_EXAMS } from "./jobsData";
import { buildStudyReport, buildWeekPlan, MIN_ANSWERED } from "./studyReport";
import useJobStore from "./useJobStore";

const COLORS = { weak: "#BF3F2B", okay: "#B7791F", strong: "#1C7C55" };
const key = (subject, chapter) => `${subject}|${chapter}`;

function Section({ title, subtitle, children }) {
  return (
    <View className="mb-4 rounded-[18px] bg-sg-surface p-4">
      <Text className="text-[17px] leading-[24px] font-sg-display text-sg-text">{title}</Text>
      {subtitle ? <Text className="mb-2 text-[13px] leading-[19px] font-sg-medium text-sg-muted">{subtitle}</Text> : null}
      {children}
    </View>
  );
}

function TopicRow({ row, level, onPractice, t }) {
  const percent = Math.round(row.accuracy * 100);
  return (
    <View className="border-t border-sg-border py-3">
      <View className="flex-row items-center">
        <View className="flex-1 pr-2">
          <Text className="text-[15px] font-sg-bold text-sg-text">{t(row.chapter)}</Text>
          <Text className="text-[13px] font-sg-medium text-sg-muted">
            {t("{correct} of {total} correct", row)} · {t(row.subject)}
          </Text>
        </View>
        <Text className="text-[15px] font-sg-bold" style={{ color: COLORS[level] }}>{percent}%</Text>
        {onPractice ? (
          <Pressable onPress={onPractice} accessibilityRole="button" accessibilityLabel={t("Practise {topic}", { topic: t(row.chapter) })} className="ml-2 h-11 w-11 items-center justify-center">
            <Ionicons name="play-circle" size={30} color={COLORS[level]} />
          </Pressable>
        ) : null}
      </View>
      <View className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-sg-bg2">
        <View className="h-full rounded-full" style={{ width: `${percent}%`, backgroundColor: COLORS[level] }} />
      </View>
    </View>
  );
}

// Pass examId for a job with its own exam page, or jobId for any other job.
export function MyReportButton({ examId, jobId, stateBoard, navigation, t }) {
  const { goals } = useJobStore();
  const job = jobId ? JOBS.find((item) => item.id === jobId) : null;
  const goalId = job ? goalIdForJob(job) : examId;
  if (!goalId || !goals[goalId]) return null;
  return (
    <Pressable
      onPress={() => navigation.navigate("MyReportScreen", job ? { jobId: job.id, stateBoard } : { examId, stateBoard })}
      accessibilityRole="button"
      className="mb-5 min-h-[56px] flex-row items-center rounded-[16px] bg-sg-surface px-4 active:bg-sg-bg2"
    >
      <Ionicons name="analytics-outline" size={22} color="#0F6E78" />
      <View className="mx-3 flex-1">
        <Text className="text-[16px] font-sg-bold text-sg-text">{t("My strengths and weak topics")}</Text>
        <Text className="text-[13px] leading-[19px] font-sg-medium text-sg-muted">{t("And a 7-day plan from your quiz results")}</Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color="#14342A" />
    </Pressable>
  );
}

export default function MyReportScreen({ navigation, route }) {
  const { examId, jobId, stateBoard } = route?.params || {};
  const { t } = useCareerLanguage(stateBoard);
  const { goals } = useJobStore();
  // A job without a verified exam page is reported on the common topics it practised.
  const job = jobId ? JOBS.find((item) => item.id === jobId) : null;
  const goalId = job ? goalIdForJob(job) : examId;
  const exam = JOB_EXAMS.find((item) => item.id === goalId);
  const common = Boolean(job && !exam);
  const commonTopics = useCommonTopics(job);
  const [examTopics, setTopics] = useState(null);
  const topics = common ? commonTopics : examTopics;
  const header = common ? { icon: "briefcase-outline", name: t(job.name) } : exam;

  useEffect(() => {
    if (!exam) return undefined;
    let active = true;
    fetch(buildJobsIndexUrl(exam.id))
      .then((response) => (response.ok ? response.json() : { results: [] }))
      .then((data) => active && setTopics(Array.isArray(data?.results) ? data.results : []))
      .catch(() => active && setTopics([]));
    return () => {
      active = false;
    };
  }, [exam]);

  const history = goals[goalId]?.quizHistory || [];
  if (!header) {
    return (
      <CareerPage contentClassName="px-4">
        <ScreenHeader tone="teal" title={t("My strengths and weak topics")} />
        <SGEmptyState title={t("Job not found")} subtitle={t("Go back and pick another one.")} />
      </CareerPage>
    );
  }
  if (!topics) {
    return (
      <CareerPage contentClassName="px-4">
        <ScreenHeader tone="teal" icon={header.icon} title={header.name} subtitle={t("My strengths and weak topics")} />
        <ActivityIndicator color="#0F6E78" style={{ marginVertical: 24 }} />
      </CareerPage>
    );
  }

  const report = buildStudyReport(history, topics);
  const plan = buildWeekPlan(report, { hasMock: Boolean(!common && exam.mockTests?.length) });
  const fileFor = Object.fromEntries(topics.map((topic) => [key(topic.subject, topic.chapter), topic]));
  const practise = (row) => {
    const topic = fileFor[key(row.subject, row.chapter)];
    if (!topic) return null;
    if (common) return () => startCommonQuiz(navigation, topic, goalId, stateBoard);
    return () =>
      navigation.navigate("Quiz", { stateBoard, subject: topic.subject, chapter: topic.chapter, chapterSlug: topic.slug, chapterFile: topic.file, jobExamId: exam.id });
  };
  const openMock = () => !common && navigation.navigate("MockTestScreen", { examId: exam.id, testId: exam.mockTests[0].id, stateBoard });
  const rated = report.weak.length + report.okay.length + report.strong.length;

  return (
    <CareerPage>
      <ScreenHeader tone="teal" icon={header.icon} title={header.name} subtitle={t("My strengths and weak topics")} />

      {!rated ? (
        <GoodToKnow
          title={t("Take a few topic quizzes first")}
          text={t("Your report appears once you have answered at least {n} questions in a topic.", { n: MIN_ANSWERED })}
        />
      ) : null}

      {report.weak.length ? (
        <Section title={t("Work on these first")} subtitle={t("Below 60% in your latest attempts")}>
          {report.weak.map((row) => (
            <TopicRow key={key(row.subject, row.chapter)} row={row} level="weak" onPractice={practise(row)} t={t} />
          ))}
        </Section>
      ) : null}
      {report.okay.length ? (
        <Section title={t("Getting there")} subtitle={t("60% to 79%")}>
          {report.okay.map((row) => (
            <TopicRow key={key(row.subject, row.chapter)} row={row} level="okay" onPractice={practise(row)} t={t} />
          ))}
        </Section>
      ) : null}
      {report.strong.length ? (
        <Section title={t("Your strengths")} subtitle={t("80% or more")}>
          {report.strong.map((row) => (
            <TopicRow key={key(row.subject, row.chapter)} row={row} level="strong" t={t} />
          ))}
        </Section>
      ) : null}

      {plan.length ? (
        <Section title={t("Your plan for the next 7 days")} subtitle={t("Built from your quiz results. It changes as you practise.")}>
          {plan.map((day) => (
            <View key={day.day} className="flex-row items-start border-t border-sg-border py-3">
              <Text className="w-16 text-[14px] font-sg-bold text-[#0F6E78]">{t("Day {n}", { n: day.day })}</Text>
              <View className="flex-1">
                {day.mock ? (
                  <Pressable onPress={openMock} accessibilityRole="button" className="min-h-[44px] justify-center">
                    <Text className="text-[15px] font-sg-bold text-sg-text">{t("Take the full mock test and compare your score")}</Text>
                  </Pressable>
                ) : (
                  <>
                    <Text className="text-[15px] font-sg-bold text-sg-text">
                      {t(
                        day.focus.why === "weak" ? "Practise {topic} again and read every explanation" :
                          day.focus.why === "okay" ? "One more quiz on {topic} to make it strong" :
                            day.focus.why === "more" ? "Answer more questions in {topic}" : "Try {topic} for the first time",
                        { topic: t(day.focus.chapter) }
                      )}
                    </Text>
                    {day.revise ? (
                      <Text className="text-[13px] leading-[19px] font-sg-medium text-sg-muted">{t("Quick revision: {topic}", { topic: t(day.revise.chapter) })}</Text>
                    ) : null}
                  </>
                )}
              </View>
            </View>
          ))}
        </Section>
      ) : null}

      {report.mocks.length ? (
        <Section title={t("Mock test scores")}>
          {report.mocks.slice(-5).map((mock, index) => (
            <View key={mock.at || index} className="mb-2 flex-row items-center">
              <Text className="w-28 text-[13px] font-sg-medium text-sg-muted">{mock.at ? new Date(mock.at).toLocaleDateString() : ""}</Text>
              <View className="h-2.5 flex-1 overflow-hidden rounded-full bg-sg-bg2">
                <View className="h-full rounded-full bg-[#0F6E78]" style={{ width: `${Math.max(0, Math.min(100, mock.percent))}%` }} />
              </View>
              <Text className="ml-2 w-12 text-right text-[14px] font-sg-bold text-sg-text">{mock.percent}%</Text>
            </View>
          ))}
        </Section>
      ) : null}

      {report.untried.length ? (
        <Section title={t("Not tried yet")}>
          {report.untried.map((topic) => (
            <Pressable
              key={key(topic.subject, topic.chapter)}
              onPress={practise(topic)}
              accessibilityRole="button"
              className="min-h-[44px] flex-row items-center border-t border-sg-border"
            >
              <Text className="flex-1 text-[15px] font-sg-semibold text-sg-text">{t(topic.chapter)}</Text>
              <Ionicons name="play-circle-outline" size={24} color="#0F6E78" />
            </Pressable>
          ))}
        </Section>
      ) : null}
    </CareerPage>
  );
}
