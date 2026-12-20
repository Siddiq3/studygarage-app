import React from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import ScreenHeader from "../../design-system/components/ScreenHeader";
import SGEmptyState from "../../design-system/components/SGEmptyState";
import useCareerLanguage from "../career/careerI18n";
import { CareerPage, GoodToKnow } from "../career/careerUi";
import { COMMON_GROUPS, goalIdForJob, startCommonQuiz, useCommonTopics } from "./commonPractice";
import { JOBS } from "./jobsCatalog";
import useJobStore from "./useJobStore";

export function CommonPracticeButton({ job, stateBoard, navigation, t }) {
  if (!job) return null;
  return (
    <Pressable
      onPress={() => navigation.navigate("CommonPracticeScreen", { jobId: job.id, stateBoard })}
      accessibilityRole="button"
      className="mb-4 min-h-[56px] flex-row items-center rounded-[16px] bg-[#F2B632] px-4 active:opacity-90"
    >
      <Ionicons name="flash" size={22} color="#14342A" />
      <View className="mx-3 flex-1">
        <Text className="text-[16px] font-sg-bold text-sg-board">{t("Practice quiz and earn coins")}</Text>
        <Text className="text-[13px] leading-[19px] font-sg-medium text-sg-board">{t("Maths, reasoning, English and general awareness")}</Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color="#14342A" />
    </Pressable>
  );
}

export default function CommonPracticeScreen({ navigation, route }) {
  const { jobId, stateBoard } = route?.params || {};
  const { t } = useCareerLanguage(stateBoard);
  const { goals } = useJobStore();
  const job = JOBS.find((item) => item.id === jobId);
  const topics = useCommonTopics(job);
  const goalId = job ? goalIdForJob(job) : null;
  const goal = goalId ? goals[goalId] : null;
  const history = goal?.quizHistory || [];

  if (!job) {
    return (
      <CareerPage contentClassName="px-4">
        <ScreenHeader tone="teal" title={t("Practice")} />
        <SGEmptyState title={t("Job not found")} subtitle={t("Go back and pick another one.")} />
      </CareerPage>
    );
  }

  return (
    <CareerPage>
      <ScreenHeader tone="teal" icon="flash" eyebrow={t("Practice")} title={t(job.name)} subtitle={t("Topics most recruitment exams share")} />
      {goal ? (
        <Pressable
          onPress={() => navigation.navigate("MyReportScreen", { jobId: job.id, stateBoard })}
          accessibilityRole="button"
          className="mb-4 min-h-[52px] flex-row items-center rounded-[16px] bg-sg-surface px-4 active:bg-sg-bg2"
        >
          <Ionicons name="analytics-outline" size={20} color="#0F6E78" />
          <Text className="ml-2 flex-1 text-[15px] font-sg-bold text-sg-text">{t("My strengths and weak topics")}</Text>
          <Ionicons name="chevron-forward" size={18} color="#14342A" />
        </Pressable>
      ) : (
        <GoodToKnow title={t("Save your results")} text={t("Make this your target job to keep your scores and see your strong and weak topics.")} />
      )}
      <Text className="mb-3 text-[14px] leading-[21px] font-sg-medium text-sg-muted">
        {t("Original practice questions, written and checked by AI. These are not past exam questions. Check your notice for topics only your exam has.")}
      </Text>

      {!topics ? <ActivityIndicator color="#0F6E78" style={{ marginVertical: 24 }} /> : null}
      {topics && !topics.length ? (
        <SGEmptyState title={t("Practice questions are coming soon")} subtitle={t("We publish questions only after their answers pass a check.")} />
      ) : null}

      {(topics || []).length
        ? COMMON_GROUPS.map((group) => {
            const list = topics.filter((topic) => topic.group === group);
            if (!list.length) return null;
            return (
              <View key={group} className="mb-4">
                <Text className="mb-2 text-[17px] font-sg-display text-sg-text">{t(group)}</Text>
                {list.map((topic) => {
                  const last = [...history].reverse().find((item) => item.chapter === topic.chapter && item.subject === topic.subject);
                  return (
                    <Pressable
                      key={`${topic.examId}-${topic.slug}`}
                      onPress={() => startCommonQuiz(navigation, topic, goalId, stateBoard)}
                      accessibilityRole="button"
                      className="mb-2.5 min-h-[64px] flex-row items-center rounded-[18px] bg-sg-surface p-4 active:bg-sg-bg2"
                    >
                      <View className="flex-1 pr-2">
                        <Text className="text-[16px] leading-[22px] font-sg-display text-sg-text">{t(topic.chapter)}</Text>
                        {last ? (
                          <Text className="mt-0.5 text-[13px] leading-[19px] font-sg-bold text-[#1C7C55]">
                            {t("Last time: {correct} correct, {incorrect} wrong", last)}
                          </Text>
                        ) : null}
                      </View>
                      <Ionicons name="play-circle" size={32} color="#0F6E78" />
                    </Pressable>
                  );
                })}
              </View>
            );
          })
        : null}
    </CareerPage>
  );
}
