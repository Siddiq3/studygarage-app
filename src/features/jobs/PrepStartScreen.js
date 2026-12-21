import React from "react";
import { ActivityIndicator, Linking, Pressable, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import ScreenHeader from "../../design-system/components/ScreenHeader";
import SGEmptyState from "../../design-system/components/SGEmptyState";
import useCareerLanguage from "../career/careerI18n";
import { CareerPage, GoodToKnow } from "../career/careerUi";
import { JOB_EXAMS, PRACTICE_ENABLED } from "./jobsData";
import { DayPlanButton } from "./DayPlanScreen";
import usePrepPlans, { findPrepPlan } from "./prepStart";

function Card({ title, children, accent }) {
  return (
    <View className={`mb-4 rounded-[18px] bg-sg-surface p-4 ${accent ? "border-l-4 border-[#F2B632]" : ""}`}>
      <Text className="mb-2 text-[17px] leading-[24px] font-sg-display text-sg-text">{title}</Text>
      {children}
    </View>
  );
}

function Line({ text, number }) {
  return (
    <View className="mb-1.5 flex-row items-start">
      <Text className="w-6 text-[15px] leading-[22px] font-sg-bold text-[#0F6E78]">{number ? `${number}.` : "•"}</Text>
      <Text className="flex-1 text-[15px] leading-[22px] font-sg-medium text-sg-text">{text}</Text>
    </View>
  );
}

function LinkRow({ item, t }) {
  return (
    <Pressable onPress={() => Linking.openURL(item.url).catch(() => {})} accessibilityRole="link" className="mb-2 min-h-[44px] flex-row items-center">
      <View className="flex-1 pr-2">
        <Text className="text-[15px] font-sg-bold text-[#0F6E78]">{t(item.name)}</Text>
        <Text className="text-[13px] leading-[19px] font-sg-medium text-sg-muted">{t(item.what)}</Text>
      </View>
      <Ionicons name="open-outline" size={18} color="#0F6E78" />
    </Pressable>
  );
}

export function PrepStartButton({ jobId, stateBoard, navigation, t }) {
  const { plans } = usePrepPlans();
  if (!findPrepPlan(plans, jobId)) return null;
  return (
    <Pressable
      onPress={() => navigation.navigate("PrepStartScreen", { jobId, stateBoard })}
      accessibilityRole="button"
      className="mb-5 min-h-[56px] flex-row items-center rounded-[16px] bg-sg-board px-4 active:opacity-90"
    >
      <Ionicons name="rocket-outline" size={22} color="#F2B632" />
      <View className="mx-3 flex-1">
        <Text className="text-[16px] font-sg-bold text-[#F4EFE2]">{t("Where to start")}</Text>
        <Text className="text-[13px] leading-[19px] font-sg-medium text-[#B5C6BB]">{t("Exam pattern and a 4-week starter plan")}</Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color="#F4EFE2" />
    </Pressable>
  );
}

export default function PrepStartScreen({ navigation, route }) {
  const { jobId, stateBoard } = route?.params || {};
  const { t } = useCareerLanguage(stateBoard);
  const { status, plans, checked } = usePrepPlans();
  const plan = findPrepPlan(plans, jobId);

  if (!plan) {
    return (
      <CareerPage contentClassName="px-4">
        <ScreenHeader tone="teal" title={t("Where to start")} />
        {status === "loading" ? (
          <ActivityIndicator color="#0F6E78" style={{ marginVertical: 24 }} />
        ) : status === "offline" ? (
          <SGEmptyState title={t("Could not load the plan")} subtitle={t("Connect to the internet once, then open this page again.")} />
        ) : (
          <SGEmptyState title={t("No plan yet")} subtitle={t("Go back and pick another job.")} />
        )}
      </CareerPage>
    );
  }

  const source = plan.source;
  // A verified exam page has the exam's own topics. Every other job practises the common topics.
  const examPage = plan.examId && JOB_EXAMS.find((exam) => exam.id === plan.examId && exam.verified);
  const practise = () =>
    examPage
      ? navigation.navigate("JobDetailScreen", { examId: examPage.id, stateBoard, initialTab: "practice" })
      : navigation.navigate("CommonPracticeScreen", { jobId, stateBoard });
  return (
    <CareerPage>
      <ScreenHeader tone="teal" icon="rocket" eyebrow={t("Where to start")} title={t(plan.name)} subtitle={t(plan.level)} />
      <Text className="mb-4 text-[15px] leading-[22px] font-sg-medium text-sg-muted">{t(plan.intro)}</Text>
      <DayPlanButton jobId={jobId} stateBoard={stateBoard} navigation={navigation} t={t} />

      <Card title={t("Start here")}>
        {plan.firstSteps.map((step, index) => (
          <Line key={step} number={index + 1} text={t(step)} />
        ))}
      </Card>

      <Card title={t("Exam pattern")}>
        {plan.pattern.map((stage) => (
          <View key={stage.stage} className="mb-2">
            <Text className="mb-1 text-[15px] font-sg-bold text-sg-text">{t(stage.stage)}</Text>
            {stage.rows.map((row) => (
              <Line key={row} text={t(row)} />
            ))}
            {stage.time ? <Text className="text-[13px] leading-[19px] font-sg-medium text-sg-muted">{t("Time: {time}", { time: t(stage.time) })}</Text> : null}
            {stage.negative ? (
              <Text className="text-[13px] leading-[19px] font-sg-medium text-sg-muted">{t("Negative marking: {rule}", { rule: t(stage.negative) })}</Text>
            ) : null}
          </View>
        ))}
        <Text className="mt-1 text-[13px] leading-[19px] font-sg-medium text-sg-muted">{t(source.note)}</Text>
        {source.url ? (
          <Pressable onPress={() => Linking.openURL(source.url).catch(() => {})} accessibilityRole="link" className="mt-2 min-h-[44px] flex-row items-center">
            <Text className="flex-1 text-[15px] font-sg-bold text-[#0F6E78]">{t(source.official ? "Read the official notice" : "Read the notice we used")}</Text>
            <Ionicons name="open-outline" size={18} color="#0F6E78" />
          </Pressable>
        ) : null}
      </Card>

      {plan.weeks.map((week) => (
        <Card key={week.week} accent title={t("Week {n}: {focus}", { n: week.week, focus: t(week.focus) })}>
          {week.daily.map((item) => (
            <Line key={item} text={t(item)} />
          ))}
          {week.mock ? <Text className="mt-1 text-[15px] leading-[22px] font-sg-bold text-sg-text">{t(week.mock)}</Text> : null}
          <View className="mt-2 flex-row flex-wrap">
            {week.quiz.map((topic) => (
              <View key={topic} className="mb-1.5 mr-1.5 rounded-full bg-sg-bg2 px-3 py-1">
                <Text className="text-[13px] font-sg-bold text-[#0F6E78]">{t(topic)}</Text>
              </View>
            ))}
          </View>
        </Card>
      ))}

      {PRACTICE_ENABLED ? (
        <Pressable
          onPress={practise}
          accessibilityRole="button"
          className="mb-4 min-h-[52px] flex-row items-center justify-center rounded-[16px] bg-[#F2B632] px-4 active:opacity-90"
        >
          <Ionicons name="play-circle" size={20} color="#14342A" />
          <Text className="ml-2 text-[16px] font-sg-bold text-sg-board">{t("Practise topic quizzes")}</Text>
        </Pressable>
      ) : null}

      {plan.previousPapers.length ? (
        <Card title={t("Previous papers")}>
          {plan.previousPapers.map((paper) => (
            <LinkRow key={paper.url} item={paper} t={t} />
          ))}
        </Card>
      ) : null}

      <Card title={t("Free resources")}>
        {plan.resources.map((resource) => (
          <LinkRow key={resource.url} item={resource} t={t} />
        ))}
      </Card>

      <GoodToKnow title={t("Tip")} text={t(plan.tip)} />
      {checked ? <Text className="mb-2 text-[13px] leading-[19px] font-sg-medium text-sg-muted">{t("Last checked: {date}", { date: checked })}</Text> : null}
    </CareerPage>
  );
}
