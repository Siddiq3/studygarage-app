import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import * as Haptics from "expo-haptics";
import ScreenHeader from "../../design-system/components/ScreenHeader";
import { CareerPage } from "../career/careerUi";
import useCareerLanguage from "../career/careerI18n";
import { toLocalDateKey } from "../../utils/dateKey";
import { COINS, dayNumberOf, daysBetween, dayStatus, formatDate, isTaskDay, questionsForTopic, streakOn, topicsFor, translator } from "./ssc100Plan";
import { loadBank, loadLevel, loadPlan, loadProgress, saveLevel, tick } from "./ssc100Store";

const TYPE_COLORS = { fa3: "#8C2F4B", selfStudy: "#2B6A8F", preFinal: "#C4551A", grandTest: "#9A6400", holiday: "#5F6A63", study: "#17694F" };
const addDays = (key, n) => {
  const d = new Date(`${key}T12:00:00`);
  d.setDate(d.getDate() + n);
  return toLocalDateKey(d);
};

function LevelChoice({ t, onPick, current }) {
  return (
    <View className="mb-4 rounded-[18px] border border-sg-border bg-sg-surface p-4">
      <Text className="text-[20px] font-sg-display text-sg-text">{t("chooseLevel")}</Text>
      <Text className="mb-3 mt-0.5 text-[14px] font-sg-medium text-sg-muted">{t("chooseLevelBody")}</Text>
      {[
        ["1", "rising", "risingBody"],
        ["2", "shining", "shiningBody"],
      ].map(([level, title, body]) => (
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

function Step({ label, checked, disabled, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || checked}
      accessibilityRole="checkbox"
      accessibilityState={{ checked, disabled }}
      className={`mb-2 min-h-[52px] flex-row items-center rounded-[14px] border px-3.5 ${checked ? "border-[#1C7C55] bg-[#DDEFE3]" : "border-sg-border bg-white"} ${disabled ? "opacity-50" : ""}`}
    >
      <Ionicons name={checked ? "checkmark-circle" : "ellipse-outline"} size={24} color={checked ? "#1C7C55" : "#5F6A63"} />
      <Text className="ml-3 flex-1 text-[16px] font-sg-semibold text-sg-text">{label}</Text>
    </Pressable>
  );
}

function QuestionCard({ item, number, t, lang }) {
  const [open, setOpen] = useState(false);
  const [passageOpen, setPassageOpen] = useState(false);
  const explanation = item.explanation?.[lang] || item.explanation?.en;
  const options = (list) =>
    list?.map((option, i) => (
      <Text key={i} className="mt-1 pl-2 text-[15px] leading-[22px] font-sg-medium text-sg-text">
        {String.fromCharCode(97 + i)}) {option}
      </Text>
    ));
  return (
    <View className="mb-2.5 rounded-[14px] border border-sg-border bg-white p-3.5">
      <View className="mb-1 flex-row items-center">
        <Text className="text-[13px] font-sg-bold text-[#17694F]">Q{number}</Text>
        {item.marks ? <Text className="ml-2 text-[12px] font-sg-semibold text-sg-muted">{t("marks", { marks: item.marks })}</Text> : null}
      </View>
      {item.type === "passage" ? (
        <>
          <Pressable onPress={() => setPassageOpen(!passageOpen)} accessibilityRole="button" className="min-h-[40px] justify-center">
            <Text className="text-[14px] font-sg-bold text-[#0F6E78]">{passageOpen ? t("hidePassage") : t("readPassage")}</Text>
          </Pressable>
          {passageOpen ? <Text className="mb-2 text-[15px] leading-[23px] font-sg-regular text-sg-text">{item.passage}</Text> : null}
          {item.questions.map((sub, i) => (
            <View key={i} className="mt-1.5">
              <Text className="text-[15px] leading-[22px] font-sg-semibold text-sg-text">
                {i + 1}. {sub.question}
              </Text>
              {options(sub.options)}
            </View>
          ))}
        </>
      ) : (
        <>
          <Text className="text-[16px] leading-[23px] font-sg-semibold text-sg-text">{item.question}</Text>
          {options(item.options)}
        </>
      )}
      {/* Answers are added later; the toggle appears only once a question has one. */}
      {item.answer ? (
        <Pressable onPress={() => setOpen(!open)} accessibilityRole="button" className="mt-2 min-h-[40px] justify-center">
          <Text className="text-[14px] font-sg-bold text-[#0F6E78]">{open ? t("hideAnswer") : t("showAnswer")}</Text>
        </Pressable>
      ) : null}
      {open ? (
        <View className="mt-1 rounded-[10px] bg-[#DDEBE2] p-3">
          <Text className="text-[15px] leading-[22px] font-sg-semibold text-sg-text">{item.answer}</Text>
          {explanation ? <Text className="mt-1.5 text-[14px] leading-[21px] font-sg-medium text-sg-muted">{explanation}</Text> : null}
        </View>
      ) : null}
    </View>
  );
}

// One day of the plan: level choice (first time), the official topics, checklist, and the day's questions.
// Opens on today; the calendar opens it on any other date.
export default function Ssc100DayScreen({ navigation, route }) {
  const { lang: appLang, setLanguage } = useCareerLanguage("Andhra Pradesh");
  const lang = appLang === "te" ? "te" : "en";
  const t = useMemo(() => translator(lang), [lang]);
  const today = toLocalDateKey();
  const [date, setDate] = useState(route?.params?.date || today);
  const [plan, setPlan] = useState(null);
  const [failed, setFailed] = useState(false);
  const [level, setLevel] = useState(null);
  const [choosing, setChoosing] = useState(false);
  const [progress, setProgress] = useState({});
  const [banks, setBanks] = useState({});
  const [earned, setEarned] = useState(0);
  const requested = useRef(new Set());

  const load = useCallback(() => {
    setFailed(false);
    Promise.all([loadPlan(), loadLevel(), loadProgress()])
      .then(([loadedPlan, savedLevel, savedProgress]) => {
        setPlan(loadedPlan);
        setLevel(savedLevel);
        setChoosing(!savedLevel);
        setProgress(savedProgress);
      })
      .catch(() => setFailed(true));
  }, []);
  useEffect(load, [load]);

  const day = plan?.days.find((d) => d.date === date);
  const topics = level ? topicsFor(day, level) : [];

  // Question files are large: fetch only the subjects this day needs, each once.
  const subjects = [...new Set(topics.map((topic) => topic.s))].join(",");
  useEffect(() => {
    for (const subject of subjects ? subjects.split(",") : []) {
      if (requested.current.has(subject)) continue;
      requested.current.add(subject);
      loadBank(subject)
        .then((bank) => setBanks((all) => ({ ...all, [subject]: bank })))
        .catch(() => requested.current.delete(subject));
    }
  }, [subjects]);

  if (!plan) {
    return (
      <CareerPage>
        <ScreenHeader tone="board" title={t("cardTitle")} />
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

  const status = dayStatus(plan, today);
  const entry = progress[date] || {};
  const taskDay = level && isTaskDay(day, level);
  const isToday = date === today;
  const streak = level ? streakOn(plan, progress, level, today) : 0;
  const inPlan = date >= plan.start && date <= plan.end;
  const headline =
    status.phase === "exam" ? t("examLine") : status.phase === "before" ? t("beforeLine", { left: status.daysToExam }) : t("dayLine", { day: status.dayNumber, left: status.daysToExam });

  const pickLevel = (next) => {
    Haptics.selectionAsync().catch(() => {});
    setLevel(next);
    setChoosing(false);
    saveLevel(next);
  };
  const step = async (name) => {
    Haptics.selectionAsync().catch(() => {});
    const result = await tick(plan, level, date, today, name);
    setProgress(result.progress);
    if (result.coins) {
      setEarned(result.coins);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    }
  };
  let questionNumber = 0;

  return (
    <CareerPage>
      <ScreenHeader
        tone="board"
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

      {choosing || !level ? <LevelChoice t={t} current={level} onPick={pickLevel} /> : null}

      {level ? (
        <>
          {/* Date bar: previous / next day, level, calendar */}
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
              <Text className="text-[13px] font-sg-bold text-sg-text">{t(level === "2" ? "shining" : "rising")}</Text>
              <Text className="ml-1.5 text-[13px] font-sg-semibold text-[#0F6E78]">{t("change")}</Text>
            </Pressable>
            {streak ? <Text className="mb-2 mr-2 text-[14px] font-sg-bold text-[#C4551A]">{t("streak", { days: streak })}</Text> : null}
            <Pressable onPress={() => navigation.navigate("Ssc100CalendarScreen")} accessibilityRole="button" className="mb-2 min-h-[32px] flex-row items-center rounded-full bg-sg-board px-3">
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
                  <View key={subject} className="mb-1.5 mr-1.5 rounded-[10px] bg-sg-surface px-2.5 py-1 border border-sg-border">
                    <Text className="text-[13px] font-sg-semibold text-sg-text">{plan.subjects[subject]?.[lang] || subject}</Text>
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          {taskDay ? (
            <>
              <Text className="mb-2 text-[18px] font-sg-display text-sg-text">{t("todaysWork")}</Text>
              {topics.map((topic, i) => (
                <View key={i} className="mb-2.5 rounded-[14px] bg-sg-board p-3.5">
                  <Text className="text-[13px] font-sg-bold text-[#F2B632]">{plan.subjects[topic.s]?.[lang] || topic.s}</Text>
                  <Text className="mt-0.5 text-[16px] leading-[22px] font-sg-semibold text-[#F4EFE2]">{topic.t}</Text>
                  {topic.slip ? <Text className="mt-1 text-[13px] font-sg-medium text-[#B5C6BB]">{t("slipTest", { text: topic.slip })}</Text> : null}
                </View>
              ))}

              <View className="mt-2">
                <Step label={t("revise")} checked={entry.revise} onPress={() => step("revise")} />
                <Step label={t("practise")} checked={entry.practise} onPress={() => step("practise")} />
                <Step
                  label={entry.done ? t("doneAlready") : isToday ? t("done", { coins: COINS.day }) : t("donePast")}
                  checked={entry.done}
                  disabled={!entry.revise || !entry.practise || date > today}
                  onPress={() => step("done")}
                />
                {earned ? <Text className="mb-2 text-center text-[16px] font-sg-bold text-[#9A6400]">{t("coinsEarned", { coins: earned })} 🪙</Text> : null}
                {date < today && !entry.done ? <Text className="mb-2 text-[13px] font-sg-medium text-sg-muted">{t("pastNote")}</Text> : null}
                {date > today ? <Text className="mb-2 text-[13px] font-sg-medium text-sg-muted">{t("futureNote")}</Text> : null}
              </View>

              {/* Revision and test topics have no chapter, so no questions to list. */}
              {topics.some((topic) => topic.ch.length) ? (
                <>
                  <Text className="mb-1 mt-3 text-[18px] font-sg-display text-sg-text">{t("questions")}</Text>
                  <Text className="mb-2.5 text-[13px] font-sg-medium text-sg-muted">{t("answersSoon")}</Text>
                </>
              ) : null}
              {topics.filter((topic) => topic.ch.length).map((topic, i) => {
                const bank = banks[topic.s];
                if (!bank)
                  return (
                    <View key={i} className="my-3">
                      <ActivityIndicator color="#17694F" />
                    </View>
                  );
                const list = questionsForTopic(plan, bank, date, topic, level);
                return (
                  <View key={i} className="mb-2">
                    <Text className="mb-1.5 text-[14px] font-sg-bold text-[#17694F]">{plan.subjects[topic.s]?.[lang] || topic.s}</Text>
                    {list.length ? (
                      list.map((item) => <QuestionCard key={item.id} item={item} number={++questionNumber} t={t} lang={lang} />)
                    ) : (
                      <Text className="mb-2 text-[14px] font-sg-medium text-sg-muted">{t("noQuestions")}</Text>
                    )}
                  </View>
                );
              })}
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
