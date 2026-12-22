import React, { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import * as Haptics from "expo-haptics";
import { useFocusEffect } from "@react-navigation/native";
import ScreenHeader from "../../design-system/components/ScreenHeader";
import { CareerPage } from "../career/careerUi";
import useCareerLanguage from "../career/careerI18n";
import useInterstitialAd from "../../../InterstitialAdComponent";
import { toLocalDateKey } from "../../utils/dateKey";
import { COINS, PROBLEM_TEXT, topicKey, dayNumberOf, daysBetween, dayStatus, formatDate, formatTime, isTaskDay, levelTitle, levelsOf, streakOn, topicsFor, translator } from "./ssc100Plan";
import { storeFor } from "./ssc100Store";

const TYPE_COLORS = { fa3: "#8C2F4B", selfStudy: "#2B6A8F", preFinal: "#C4551A", grandTest: "#9A6400", holiday: "#5F6A63", study: "#17694F" };
const addDays = (key, n) => {
  const d = new Date(`${key}T12:00:00`);
  d.setDate(d.getDate() + n);
  return toLocalDateKey(d);
};

function LevelChoice({ t, levels, onPick, current }) {
  return (
    <View className="mb-4 rounded-[18px] border border-sg-border bg-sg-surface p-4">
      <Text className="text-[20px] font-sg-display text-sg-text">{t("chooseLevel")}</Text>
      <Text className="mb-3 mt-0.5 text-[14px] font-sg-medium text-sg-muted">{t("chooseLevelBody")}</Text>
      {levels.map(([level, title, body]) => (
        <Pressable
          key={level}
          onPress={() => onPick(level)}
          accessibilityRole="button"
          accessibilityState={{ selected: current === level }}
          className={`mb-2.5 min-h-[64px] justify-center rounded-[14px] border-2 px-4 py-3 ${current === level ? "border-[#17694F] bg-[#DDEBE2]" : "border-sg-border bg-white"}`}
        >
          <Text className="text-[17px] font-sg-bold text-sg-text">{t(title)}</Text>
          <Text className="mt-0.5 text-[14px] leading-[20px] font-sg-medium text-sg-muted">{t(body)}</Text>
        </Pressable>
      ))}
    </View>
  );
}

// One day of the plan: level choice (first time), the day's school sessions and one card per subject.
// Each subject is studied on its own page. Opens on today; the calendar opens it on any other date.
export default function Ssc100DayScreen({ navigation, route }) {
  const kind = route?.params?.kind || "ssc100";
  const { claimDay, loadBank, loadLevel, loadPlan, loadProgress, saveLevel } = storeFor(kind);
  const { lang: appLang, setLanguage } = useCareerLanguage("Andhra Pradesh");
  const lang = appLang === "te" ? "te" : "en";
  const { showAd } = useInterstitialAd();
  const today = toLocalDateKey();
  const [date, setDate] = useState(route?.params?.date || today);
  const [plan, setPlan] = useState(null);
  const [failed, setFailed] = useState(false);
  const [level, setLevel] = useState(null);
  const [choosing, setChoosing] = useState(false);
  const [progress, setProgress] = useState({});
  const [problem, setProblem] = useState(null);
  const t = translator(lang, plan?.text);

  // Re-read on every visit: the student comes back here from a subject page. A day finished while offline
  // collects its coins here once the phone is back online (same day only).
  const load = useCallback(() => {
    setFailed(false);
    let active = true;
    Promise.all([loadPlan(), loadLevel(), loadProgress()])
      .then(async ([loadedPlan, savedLevel, savedProgress]) => {
        if (!active) return;
        setPlan(loadedPlan);
        setLevel(savedLevel);
        setChoosing(!savedLevel);
        setProgress(savedProgress);
        if (savedLevel && savedProgress[today]?.done && !savedProgress[today]?.onTime) {
          const outcome = await claimDay(loadedPlan, savedLevel, today, today);
          if (!active) return;
          setProgress(outcome.progress);
          setProblem(outcome.problem);
        }
      })
      .catch(() => active && setFailed(true));
    return () => {
      active = false;
    };
  }, [today, kind]);
  useFocusEffect(load);

  // Fetch the day's question files in the background, so a subject page opens at once on slow networks.
  useEffect(() => {
    if (!plan || !level) return;
    const codes = topicsFor(plan.days.find((d) => d.date === date), level).filter((topic) => topic.ch.length).map((topic) => topic.s);
    new Set(codes).forEach((code) => loadBank(code).catch(() => {}));
  }, [plan, level, date, kind]);

  if (!plan) {
    return (
      <CareerPage>
        <ScreenHeader tone="board" icon="calendar" title={t("cardTitle")} />
        {failed ? (
          <View className="items-center py-10">
            <Text className="mb-4 text-center text-[16px] font-sg-medium text-sg-text">{t("offline")}</Text>
            <Pressable onPress={load} className="min-h-[48px] justify-center rounded-[12px] bg-[#17694F] px-6">
              <Text className="text-[16px] font-sg-bold text-[#F4EFE2]">{t("retry")}</Text>
            </Pressable>
          </View>
        ) : (
          <View className="items-center py-10">
            <ActivityIndicator color="#17694F" />
            <Text className="mt-3 text-[15px] font-sg-medium text-sg-muted">{t("loading")}</Text>
          </View>
        )}
      </CareerPage>
    );
  }

  const day = plan.days.find((d) => d.date === date);
  const topics = level ? topicsFor(day, level) : [];
  const status = dayStatus(plan, today);
  const entry = progress[date] || {};
  const isToday = date === today;
  const streak = level ? streakOn(plan, progress, level, today) : 0;
  const inPlan = date >= plan.start && date <= plan.end;
  const doneCount = topics.filter((_, i) => entry.subjects?.[topicKey(topics, i)]?.done).length;
  const headline =
    status.phase === "exam" ? t("examLine") : status.phase === "before" ? t("beforeLine", { left: status.daysToExam }) : t("dayLine", { day: status.dayNumber, left: status.daysToExam });

  const pickLevel = (next) => {
    Haptics.selectionAsync().catch(() => {});
    setLevel(next);
    setChoosing(false);
    saveLevel(next);
  };
  const openSubject = (index) => {
    Haptics.selectionAsync().catch(() => {});
    showAd(); // the shared ad rule keeps it to at most one every 3 minutes
    navigation.navigate("Ssc100SubjectScreen", { date, index, kind });
  };

  return (
    <CareerPage>
      <ScreenHeader
        tone="board"
        icon="calendar"
        eyebrow={headline}
        title={t("cardTitle")}
        right={
          <Pressable
            onPress={() => setLanguage(lang === "te" ? "en" : "te")}
            accessibilityRole="button"
            accessibilityLabel="Language"
            className="min-h-[40px] justify-center rounded-[10px] border border-[#F4EFE2]/30 px-3"
          >
            <Text className="text-[14px] font-sg-bold text-[#F4EFE2]">{lang === "te" ? "English" : "తెలుగు"}</Text>
          </Pressable>
        }
      />

      {choosing || !level ? <LevelChoice t={t} levels={levelsOf(plan)} current={level} onPick={pickLevel} /> : null}

      {level ? (
        <>
          <View className="mb-3 flex-row items-center">
            <Pressable onPress={() => setDate(addDays(date, -1))} disabled={date <= plan.start} accessibilityLabel="Previous day" className="h-11 w-11 items-center justify-center">
              <Ionicons name="chevron-back" size={22} color={date <= plan.start ? "#B5C6BB" : "#1D2A24"} />
            </Pressable>
            <View className="flex-1 items-center">
              <Text className="text-[17px] font-sg-bold text-sg-text">
                {isToday ? `${t("today")} · ` : ""}
                {formatDate(date, lang)}
              </Text>
              {inPlan ? <Text className="text-[13px] font-sg-medium text-sg-muted">{t("dayLine", { day: dayNumberOf(plan, date), left: daysBetween(date, plan.examStart) })}</Text> : null}
            </View>
            <Pressable onPress={() => setDate(addDays(date, 1))} disabled={date >= plan.end} accessibilityLabel="Next day" className="h-11 w-11 items-center justify-center">
              <Ionicons name="chevron-forward" size={22} color={date >= plan.end ? "#B5C6BB" : "#1D2A24"} />
            </Pressable>
          </View>

          <View className="mb-4 flex-row flex-wrap items-center">
            {day ? (
              <View className="mb-2 mr-2 rounded-full px-3 py-1.5" style={{ backgroundColor: TYPE_COLORS[day.type] }}>
                <Text className="text-[13px] font-sg-bold text-[#F4EFE2]">{t(day.type)}</Text>
              </View>
            ) : null}
            <Pressable onPress={() => setChoosing(true)} accessibilityRole="button" className="mb-2 mr-2 min-h-[32px] flex-row items-center rounded-full border border-sg-border bg-white px-3">
              <Text className="text-[13px] font-sg-bold text-sg-text">{t(levelTitle(plan, level))}</Text>
              <Text className="ml-1.5 text-[13px] font-sg-semibold text-[#0F6E78]">{t("change")}</Text>
            </Pressable>
            {streak ? <Text className="mb-2 mr-2 text-[14px] font-sg-bold text-[#C4551A]">{t("streak", { days: streak })}</Text> : null}
            <Pressable onPress={() => navigation.navigate("Ssc100CalendarScreen", { kind })} accessibilityRole="button" className="mb-2 min-h-[32px] flex-row items-center rounded-full bg-sg-board px-3">
              <Ionicons name="calendar-outline" size={14} color="#F2B632" />
              <Text className="ml-1.5 text-[13px] font-sg-bold text-[#F4EFE2]">{t("calendar")}</Text>
            </Pressable>
          </View>

          {day?.events?.length || day?.note ? (
            <View className="mb-3 rounded-[14px] bg-[#FBEFD2] p-3.5">
              {day.events.map((event) => (
                <Text key={event} className="text-[15px] font-sg-bold text-[#14342A]">
                  {event}
                </Text>
              ))}
              {day.note ? <Text className="mt-0.5 text-[14px] font-sg-medium text-[#3A3A22]">{day.note}</Text> : null}
            </View>
          ) : null}

          {day?.sessions?.length ? (
            <View className="mb-4">
              <Text className="mb-1.5 text-[14px] font-sg-bold text-sg-muted">{t("sessions")}</Text>
              <View className="flex-row flex-wrap">
                {[...new Set(day.sessions)].map((subject) => (
                  <View key={subject} className="mb-1.5 mr-1.5 rounded-[10px] border border-sg-border bg-sg-surface px-2.5 py-1">
                    <Text className="text-[13px] font-sg-semibold text-sg-text">{plan.subjects[subject]?.[lang] || subject}</Text>
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          {isTaskDay(day, level) ? (
            <>
              <View className="mb-2 flex-row items-end justify-between">
                <Text className="text-[18px] font-sg-display text-sg-text">{t("todaysWork")}</Text>
                <Text className="text-[13px] font-sg-semibold text-sg-muted">{t("subjectsDone", { done: doneCount, total: topics.length })}</Text>
              </View>
              {topics.map((topic, i) => {
                const subject = entry.subjects?.[topicKey(topics, i)] || {};
                return (
                  <Pressable key={i} onPress={() => openSubject(i)} accessibilityRole="button" className="mb-2.5 flex-row items-center rounded-[14px] bg-sg-board p-3.5 active:opacity-90">
                    <View className="flex-1 pr-3">
                      <Text className="text-[13px] font-sg-bold text-[#F2B632]">{plan.subjects[topic.s]?.[lang] || topic.s}</Text>
                      <Text className="mt-0.5 text-[16px] leading-[22px] font-sg-semibold text-[#F4EFE2]">{topic.t}</Text>
                      {subject.seconds && !subject.done ? <Text className="mt-1 text-[13px] font-sg-medium text-[#B5C6BB]">⏱ {formatTime(subject.seconds)}</Text> : null}
                    </View>
                    {subject.done ? (
                      <Ionicons name="checkmark-circle" size={30} color="#F2B632" />
                    ) : (
                      <View className="min-h-[40px] flex-row items-center rounded-[10px] bg-[#F2B632] px-3">
                        <Text className="text-[14px] font-sg-bold text-[#14342A]">{t("openSubject")}</Text>
                        <Ionicons name="chevron-forward" size={16} color="#14342A" />
                      </View>
                    )}
                  </Pressable>
                );
              })}
              {entry.done ? (
                <Text className="mt-1 text-center text-[16px] font-sg-bold text-[#9A6400]">
                  {isToday && entry.onTime && plan.coins !== false ? `${t("dayDone", { coins: COINS.day })} 🪙` : isToday && entry.onTime ? t("dayDoneNoCoins") : isToday && problem ? t(PROBLEM_TEXT[problem]) : t("dayDoneNoCoins")}
                </Text>
              ) : null}
              {date < today && !entry.done ? <Text className="mt-1 text-[13px] font-sg-medium text-sg-muted">{t("pastNote")}</Text> : null}
              {date > today ? <Text className="mt-1 text-[13px] font-sg-medium text-sg-muted">{t("futureNote")}</Text> : null}
            </>
          ) : (
            <Text className="my-4 text-[15px] font-sg-medium text-sg-muted">{t("noTask")}</Text>
          )}
        </>
      ) : null}

      <Text className="mt-6 text-center text-[12px] leading-[17px] font-sg-medium text-sg-muted">{t("footer")}</Text>
    </CareerPage>
  );
}
