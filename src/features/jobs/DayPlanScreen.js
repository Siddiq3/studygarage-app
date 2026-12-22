import React, { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Alert, Linking, Pressable, ScrollView, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import ScreenHeader from "../../design-system/components/ScreenHeader";
import SGEmptyState from "../../design-system/components/SGEmptyState";
import useCareerLanguage from "../career/careerI18n";
import { CareerPage, GoodToKnow } from "../career/careerUi";
import { toLocalDateKey } from "../../utils/dateKey";
import { goalIdForJob, startCommonQuiz, useCommonTopics } from "./commonPractice";
import useDayPlans, { findDayPlan, findDayPlans, useDayPlanProgress } from "./dayPlan";
import {
  dateOfDay,
  dayMinutes,
  isDayDone,
  joinDay,
  planTranslator,
  latestStart,
  phaseOf,
  slotOf,
  startForJoinDay,
  summary,
  taskMinutes,
  topicFor,
} from "./dayPlanLogic";
import { PRACTICE_ENABLED } from "./jobsData";
import { JOBS } from "./jobsCatalog";
import useJobStore from "./useJobStore";

const TEAL = "#0F6E78";
const GREEN = "#1C7C55";
const GOLD = "#F2B632";
// Test and mock days stand out in the day strip.
const DAY_COLORS = { test: "#9A6400", mock: "#8C2F4B" };
const FACT_STYLE = {
  confirmed: { label: "Confirmed", color: GREEN, icon: "checkmark-circle" },
  reported: { label: "Reported, not confirmed", color: "#9A6400", icon: "alert-circle" },
  check: { label: "Check your notification", color: "#8C2F4B", icon: "document-text" },
};
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const formatDate = (key) => {
  const [year, month, day] = key.split("-").map(Number);
  return `${day} ${MONTHS[month - 1]} ${year}`;
};

function Card({ title, icon, children }) {
  return (
    <View className="mb-4 rounded-[18px] bg-sg-surface p-4">
      {title ? (
        <View className="mb-2 flex-row items-center">
          {icon ? <Ionicons name={icon} size={18} color={TEAL} style={{ marginRight: 8 }} /> : null}
          <Text className="flex-1 text-[17px] leading-[24px] font-sg-display text-sg-text">{title}</Text>
        </View>
      ) : null}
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

function SmallButton({ label, icon, onPress, filled }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      className={`mt-2 min-h-[44px] flex-row items-center justify-center rounded-[14px] px-4 active:opacity-80 ${filled ? "bg-[#F2B632]" : "border border-sg-border"}`}
    >
      {icon ? <Ionicons name={icon} size={18} color={filled ? "#14342A" : TEAL} /> : null}
      <Text className={`ml-2 text-[15px] font-sg-bold ${filled ? "text-sg-board" : "text-[#0F6E78]"}`}>{label}</Text>
    </Pressable>
  );
}

// Opens the plan from a job page or the Where to start page. Shows only when the job has a plan.
export function DayPlanButton({ jobId, stateBoard, navigation, t: appT }) {
  const { plans } = useDayPlans();
  const { lang } = useCareerLanguage(stateBoard);
  // One button per plan: AP Police has an SI plan and a Constable plan.
  return findDayPlans(plans, jobId).map((plan) => {
    const t = planTranslator(plan, lang, appT);
    return (
      <Pressable
        key={plan.id}
        onPress={() => navigation.navigate("DayPlanScreen", { jobId, planId: plan.id, stateBoard })}
        accessibilityRole="button"
        className="mb-5 min-h-[56px] flex-row items-center rounded-[16px] bg-[#0F6E78] px-4 active:opacity-90"
      >
        <Ionicons name="calendar" size={22} color={GOLD} />
        <View className="mx-3 flex-1">
          <Text className="text-[16px] font-sg-bold text-[#F4EFE2]">{t(plan.short)}</Text>
          <Text className="text-[13px] leading-[19px] font-sg-medium text-[#D3E8EA]">{t("What to study each day, with ticks")}</Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color="#F4EFE2" />
      </Pressable>
    );
  });
}

function TaskRow({ plan, task, ticked, onToggle, onPractise, onPractice, t }) {
  const slot = slotOf(plan, task);
  return (
    <View className="mb-3 flex-row items-start">
      <Pressable
        onPress={onToggle}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: ticked }}
        accessibilityLabel={t(slot.name)}
        hitSlop={6}
        className="mr-3 mt-0.5 h-11 w-11 items-center justify-center"
      >
        <Ionicons name={ticked ? "checkbox" : "square-outline"} size={28} color={ticked ? GREEN : TEAL} />
      </Pressable>
      <View className="flex-1">
        <Text className="text-[13px] font-sg-bold uppercase tracking-[0.4px] text-[#0F6E78]">
          {t("{slot} · {minutes} min", { slot: t(slot.name), minutes: taskMinutes(plan, task) })}
        </Text>
        <Text className={`mt-0.5 text-[15px] leading-[22px] font-sg-medium ${ticked ? "text-sg-muted line-through" : "text-sg-text"}`}>{t(task.text)}</Text>
        {task.revise?.length ? (
          <Text className="mt-0.5 text-[14px] leading-[20px] font-sg-bold text-sg-text">
            {t("Notes from Day {days}", { days: task.revise.join(", ") })}
          </Text>
        ) : null}
        {onPractise ? (
          <Pressable onPress={onPractise} accessibilityRole="button" className="mt-1 min-h-[40px] flex-row items-center self-start">
            <Ionicons name="play-circle" size={20} color={TEAL} />
            <Text className="ml-1.5 text-[14px] font-sg-bold text-[#0F6E78]">{t("Practise: {topic}", { topic: t(task.quiz.chapter) })}</Text>
          </Pressable>
        ) : null}
        {onPractice ? (
          <Pressable onPress={onPractice} accessibilityRole="button" className="mt-1 min-h-[40px] flex-row items-center self-start">
            <Ionicons name="flash" size={18} color={TEAL} />
            <Text className="ml-1.5 text-[14px] font-sg-bold text-[#0F6E78]">{t("Open practice quizzes")}</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

function DayStrip({ plan, progress, current, selected, onSelect, t }) {
  const ref = useRef(null);
  const CHIP = 52;
  useEffect(() => {
    const index = Math.max(0, selected - 3);
    const timer = setTimeout(() => ref.current?.scrollTo({ x: index * (CHIP + 8), animated: false }), 50);
    return () => clearTimeout(timer);
    // Only on open: scrolling on every tap would move the chip away from the finger.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <ScrollView ref={ref} horizontal showsHorizontalScrollIndicator={false} className="mb-3" contentContainerStyle={{ paddingVertical: 2 }}>
      {plan.days.map((day) => {
        const done = isDayDone(day, progress.ticks[day.day]);
        const isSelected = day.day === selected;
        const isToday = day.day === current;
        const color = DAY_COLORS[day.type];
        return (
          <Pressable
            key={day.day}
            onPress={() => onSelect(day.day)}
            accessibilityRole="button"
            accessibilityState={{ selected: isSelected }}
            accessibilityLabel={t(done ? "Day {n}, done" : "Day {n}", { n: day.day })}
            style={{ width: CHIP, marginRight: 8, borderColor: isToday ? GOLD : "transparent" }}
            className={`h-[60px] items-center justify-center rounded-[14px] border-2 ${isSelected ? "bg-sg-board" : "bg-sg-surface"}`}
          >
            <Text className={`text-[11px] font-sg-bold ${isSelected ? "text-[#B5C6BB]" : "text-sg-muted"}`}>{t("Day")}</Text>
            <Text className={`text-[17px] font-sg-display ${isSelected ? "text-[#F4EFE2]" : "text-sg-text"}`}>{day.day}</Text>
            {done ? (
              <Ionicons name="checkmark-circle" size={14} color={GREEN} />
            ) : color ? (
              <View className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />
            ) : (
              <View className="h-[14px]" />
            )}
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

function StartCard({ plan, today, onStart, t }) {
  const late = today > latestStart(plan);
  const join = joinDay(plan, today);
  const lastDayIfToday = dateOfDay(today, plan.days.length);
  return (
    <Card title={t("Start your plan")} icon="flag">
      {plan.howTo.map((line, index) => (
        <Line key={line} number={index + 1} text={t(line)} />
      ))}
      {late && join <= plan.days.length ? (
        <>
          <Text className="mb-1 mt-2 text-[14px] leading-[21px] font-sg-medium text-sg-text">
            {t("There are fewer days left than the plan has. Join at Day {n} to finish 2 days before the exam, or start at Day 1 and go faster.", { n: join })}
          </Text>
          <SmallButton filled icon="play" label={t("Join at Day {n}", { n: join })} onPress={() => onStart(startForJoinDay(today, join))} />
          <SmallButton icon="play-outline" label={t("Start at Day 1 today")} onPress={() => onStart(today)} />
        </>
      ) : late ? (
        <Text className="mt-2 text-[14px] leading-[21px] font-sg-medium text-sg-text">{t("The exam is very close. Revise your notes and practise timed questions.")}</Text>
      ) : (
        <>
          <Text className="mb-1 mt-2 text-[14px] leading-[21px] font-sg-medium text-sg-muted">
            {t("Start today and Day {n} is {date}.", { n: plan.days.length, date: formatDate(lastDayIfToday) })}
          </Text>
          <SmallButton filled icon="play" label={t("Start today")} onPress={() => onStart(today)} />
        </>
      )}
    </Card>
  );
}

export default function DayPlanScreen({ navigation, route }) {
  const { jobId, planId, stateBoard } = route?.params || {};
  const { lang, t: appT } = useCareerLanguage(stateBoard);
  const { status, plans, checked } = useDayPlans();
  const plan = findDayPlan(plans, jobId, planId);
  // Plan text comes in the plan's own translation when it has one; the screen's labels come from te.json.
  const t = planTranslator(plan, lang, appT);
  const { ready, progress, setStart, toggleTask, toggleWholeDay } = useDayPlanProgress(plan?.id);
  const { addGoal } = useJobStore();
  const job = JOBS.find((item) => item.id === jobId);
  const topics = useCommonTopics(job);
  const today = toLocalDateKey();
  const [picked, setPicked] = useState(null);

  if (!plan || !ready) {
    return (
      <CareerPage contentClassName="px-4">
        <ScreenHeader tone="teal" title={t("Daily plan")} />
        {status === "loading" || !ready ? (
          <ActivityIndicator color={TEAL} style={{ marginVertical: 24 }} />
        ) : status === "offline" ? (
          <SGEmptyState title={t("Could not load the plan")} subtitle={t("Connect to the internet once, then open this page again.")} />
        ) : (
          <SGEmptyState title={t("No plan yet")} subtitle={t("Go back and pick another job.")} />
        )}
      </CareerPage>
    );
  }

  const info = summary(plan, progress, today);
  const started = Boolean(progress.start);
  const finished = info.current > plan.days.length;
  const selected = picked ?? Math.min(Math.max(info.current, 1), plan.days.length);
  const day = plan.days[selected - 1];
  const ticked = progress.ticks[day.day] || [];
  const dayDone = isDayDone(day, ticked);
  const phase = phaseOf(plan, day.day);
  const goalId = job ? goalIdForJob(job) : null;

  const start = (date) => {
    setStart(date);
    // Practice from the plan saves scores under the job, so the strengths report can use them.
    if (goalId) addGoal(goalId);
    setPicked(null);
  };
  const changeStart = () =>
    Alert.alert(t("Change your start day?"), t("Your ticks stay. Only the day numbers move to the new dates."), [
      { text: t("Cancel"), style: "cancel" },
      { text: t("Start again today"), onPress: () => start(today) },
    ]);
  const practise = (topic) => startCommonQuiz(navigation, topic, goalId, stateBoard);
  const openPractice = () => navigation.navigate("CommonPracticeScreen", { jobId, stateBoard });

  const daysLeft = info.daysToExam > 0 ? t("{n} days to the exam", { n: info.daysToExam }) : info.daysToExam === 0 ? t("The exam is today. All the best!") : t("The exam date has passed");
  // A normal day's timetable: the slots of the first study day.
  const normalDay = plan.days.find((item) => item.type === "study");

  return (
    <CareerPage>
      <ScreenHeader tone="teal" icon="calendar" eyebrow={t(plan.short)} title={t(plan.examName)} subtitle={daysLeft} />
      <Text className="mb-4 text-[15px] leading-[22px] font-sg-medium text-sg-muted">{t(plan.intro)}</Text>

      {!started ? <StartCard plan={plan} today={today} onStart={start} t={t} /> : null}

      {started ? (
        <View className="mb-4 rounded-[18px] bg-sg-board p-4">
          <Text className="text-[22px] leading-[28px] font-sg-display text-[#F4EFE2]">
            {finished
              ? t("Plan finished")
              : info.current === 0
              ? t("Starts on {date}", { date: formatDate(progress.start) })
              : t("Day {n} of {total}", { n: info.current, total: info.total })}
          </Text>
          <Text className="mt-1 text-[14px] font-sg-medium text-[#B5C6BB]">
            {t("{done} of {total} days done", { done: info.doneCount, total: info.total })}
          </Text>
          <View className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#F4EFE2]/16">
            <View className="h-full rounded-full bg-[#F2B632]" style={{ width: `${info.percent}%` }} />
          </View>
          {info.behind > 0 ? (
            <Text className="mt-3 text-[14px] leading-[20px] font-sg-medium text-[#F4EFE2]">
              {t("{n} earlier days are not ticked yet. Do them next and keep going.", { n: info.behind })}
            </Text>
          ) : null}
          {info.behind > 0 && info.firstOpen ? (
            <Pressable onPress={() => setPicked(info.firstOpen)} accessibilityRole="button" className="mt-2 min-h-[44px] flex-row items-center self-start">
              <Text className="text-[15px] font-sg-bold text-[#F2B632]">{t("Go to Day {n}", { n: info.firstOpen })}</Text>
              <Ionicons name="arrow-forward" size={16} color={GOLD} style={{ marginLeft: 6 }} />
            </Pressable>
          ) : null}
          {finished ? (
            <Text className="mt-3 text-[14px] leading-[20px] font-sg-medium text-[#F4EFE2]">
              {t("Until the exam, revise your mistake book and one-page notes, and keep solving timed questions.")}
            </Text>
          ) : null}
        </View>
      ) : null}

      <DayStrip plan={plan} progress={progress} current={started ? info.current : 0} selected={selected} onSelect={setPicked} t={t} />

      <View className="mb-4 rounded-[18px] bg-sg-surface p-4">
        <View className="mb-1 flex-row items-center">
          <Pressable
            onPress={() => setPicked(Math.max(1, selected - 1))}
            disabled={selected <= 1}
            accessibilityRole="button"
            accessibilityLabel={t("Previous day")}
            className="h-11 w-11 items-center justify-center"
          >
            <Ionicons name="chevron-back" size={22} color={selected <= 1 ? "#B5C6BB" : TEAL} />
          </Pressable>
          <View className="flex-1 items-center">
            <Text className="text-[19px] font-sg-display text-sg-text">{t("Day {n}", { n: day.day })}</Text>
            <Text className="text-[13px] font-sg-medium text-sg-muted">
              {started ? formatDate(dateOfDay(progress.start, day.day)) : null}
              {started && day.day === info.current ? ` · ${t("Today")}` : ""}
            </Text>
          </View>
          <Pressable
            onPress={() => setPicked(Math.min(plan.days.length, selected + 1))}
            disabled={selected >= plan.days.length}
            accessibilityRole="button"
            accessibilityLabel={t("Next day")}
            className="h-11 w-11 items-center justify-center"
          >
            <Ionicons name="chevron-forward" size={22} color={selected >= plan.days.length ? "#B5C6BB" : TEAL} />
          </Pressable>
        </View>
        <Text className="mb-3 text-center text-[14px] font-sg-bold text-[#0F6E78]">
          {[phase ? t(phase.name) : null, day.title ? t(day.title) : null, t("{n} min", { n: dayMinutes(plan, day) })].filter(Boolean).join(" · ")}
        </Text>
        {day.note ? <GoodToKnow title={t("Note")} text={t(day.note)} /> : null}

        {day.tasks.map((task) => {
          const topic = PRACTICE_ENABLED ? topicFor(task, topics) : null;
          return (
            <TaskRow
              key={task.slot}
              plan={plan}
              task={task}
              ticked={ticked.includes(task.slot)}
              onToggle={() => toggleTask(day.day, task.slot)}
              onPractise={topic ? () => practise(topic) : null}
              onPractice={PRACTICE_ENABLED && task.practice ? openPractice : null}
              t={t}
            />
          );
        })}

        <SmallButton
          filled={!dayDone}
          icon={dayDone ? "refresh" : "checkmark-done"}
          label={t(dayDone ? "Untick this day" : "Mark the whole day done")}
          onPress={() => toggleWholeDay(day)}
        />
        {dayDone && day.day < plan.days.length ? (
          <SmallButton icon="arrow-forward" label={t("Go to Day {n}", { n: day.day + 1 })} onPress={() => setPicked(day.day + 1)} />
        ) : null}
      </View>

      <Card title={t("A normal day: {hours} hours", { hours: plan.hours })} icon="time">
        {normalDay.tasks.map((task) => (
          <View key={task.slot} className="mb-1.5 flex-row items-center">
            <Ionicons name={slotOf(plan, task).icon || "ellipse"} size={16} color={TEAL} />
            <Text className="ml-2 flex-1 text-[15px] font-sg-medium text-sg-text">{t(slotOf(plan, task).name)}</Text>
            <Text className="text-[15px] font-sg-bold text-sg-text">{t("{n} min", { n: taskMinutes(plan, task) })}</Text>
          </View>
        ))}
      </Card>

      <Card title={t("The exam at a glance")} icon="information-circle">
        {plan.facts.map((fact) => {
          const style = FACT_STYLE[fact.status];
          return (
            <View key={fact.text} className="mb-2.5">
              <Text className="text-[15px] leading-[22px] font-sg-medium text-sg-text">{t(fact.text)}</Text>
              <View className="mt-0.5 flex-row items-center">
                <Ionicons name={style.icon} size={14} color={style.color} />
                <Text className="ml-1 text-[12px] font-sg-bold" style={{ color: style.color }}>
                  {t(style.label)}
                </Text>
              </View>
            </View>
          );
        })}
        <Text className="mt-1 text-[13px] leading-[19px] font-sg-medium text-sg-muted">{t(plan.source.note)}</Text>
        {plan.source.url ? (
          <Pressable onPress={() => Linking.openURL(plan.source.url).catch(() => {})} accessibilityRole="link" className="mt-2 min-h-[44px] flex-row items-center">
            <Text className="flex-1 text-[15px] font-sg-bold text-[#0F6E78]">{t("Open {label}", { label: t(plan.source.label) })}</Text>
            <Ionicons name="open-outline" size={18} color={TEAL} />
          </Pressable>
        ) : null}
      </Card>

      {(plan.extras || []).map((extra) => (
        <Card key={extra.title} title={t(extra.title)} icon={extra.icon}>
          {extra.rows.map((row) => (
            <Line key={row} text={t(row)} />
          ))}
        </Card>
      ))}

      {started ? (
        <Pressable onPress={changeStart} accessibilityRole="button" className="mb-2 min-h-[44px] items-center justify-center">
          <Text className="text-[14px] font-sg-bold text-sg-muted underline">{t("Change my start day")}</Text>
        </Pressable>
      ) : null}
      {checked ? <Text className="mb-2 text-[13px] leading-[19px] font-sg-medium text-sg-muted">{t("Last checked: {date}", { date: checked })}</Text> : null}
    </CareerPage>
  );
}
