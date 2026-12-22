import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, AppState, Pressable, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import * as Haptics from "expo-haptics";
import { useIsFocused } from "@react-navigation/native";
import ScreenHeader from "../../design-system/components/ScreenHeader";
import { CareerPage } from "../career/careerUi";
import useCareerLanguage from "../career/careerI18n";
import { toLocalDateKey } from "../../utils/dateKey";
import { PROBLEM_TEXT, REVISE_SECONDS, formatDate, formatTime, questionsForTopic, subjectState, topicKey, topicsFor, translator } from "./ssc100Plan";
import { storeFor } from "./ssc100Store";

// Study time counts only while this page is open, the app is in front and the student has touched or
// scrolled in the last IDLE_MS: leaving the phone on the page does not count.
const IDLE_MS = 90 * 1000;
const SAVE_EVERY = 10;

function Check({ label, checked, disabled, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || checked}
      accessibilityRole="checkbox"
      accessibilityState={{ checked, disabled }}
      className={`min-h-[48px] flex-row items-center rounded-[12px] border px-3 ${checked ? "border-[#1C7C55] bg-[#DDEFE3]" : "border-sg-border bg-white"} ${disabled ? "opacity-50" : ""}`}
    >
      <Ionicons name={checked ? "checkmark-circle" : "ellipse-outline"} size={22} color={checked ? "#1C7C55" : "#5F6A63"} />
      <Text className="ml-2.5 flex-1 text-[15px] font-sg-semibold text-sg-text">{label}</Text>
    </Pressable>
  );
}

function QuestionCard({ item, number, t, lang, practised, canTick, onTick }) {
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
    <View className="mb-3 rounded-[14px] border border-sg-border bg-white p-3.5">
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
      <View className="mt-3">
        <Check label={t("practise")} checked={practised} disabled={!canTick} onPress={onTick} />
      </View>
    </View>
  );
}

// One subject of one day: revise, practise each question, finish. Opened from the day page.
export default function Ssc100SubjectScreen({ route }) {
  const { date, index, kind = "ssc100" } = route.params;
  const { finishSubject, loadBank, loadLevel, loadPlan, loadProgress, saveSubject } = storeFor(kind);
  const { lang: appLang } = useCareerLanguage("Andhra Pradesh");
  const lang = appLang === "te" ? "te" : "en";
  const today = toLocalDateKey();
  const focused = useIsFocused();
  const [plan, setPlan] = useState(null);
  const [level, setLevel] = useState(null);
  const [subject, setSubject] = useState({});
  const [bank, setBank] = useState(null);
  const [seconds, setSeconds] = useState(0);
  const [result, setResult] = useState(null);
  const lastTouch = useRef(Date.now());
  const appActive = useRef(AppState.currentState === "active");
  const secondsRef = useRef(0);
  secondsRef.current = seconds;
  const t = useMemo(() => translator(lang, plan?.text), [lang, plan]);

  const topics = plan && level ? topicsFor(plan.days.find((d) => d.date === date), level) : [];
  const topic = topics[index] || null;
  const key = topic ? topicKey(topics, index) : null;
  const questions = useMemo(() => (plan && bank && topic ? questionsForTopic(plan, bank, date, topic, level) : []), [plan, bank, topic, date, level]);
  const ids = questions.map((q) => q.id);
  const readOnly = date > today; // a day that has not come yet can be read, not studied
  const state = subjectState({ ...subject, seconds }, ids);

  useEffect(() => {
    let active = true;
    Promise.all([loadPlan(), loadLevel(), loadProgress()]).then(([loadedPlan, savedLevel, progress]) => {
      if (!active) return;
      const dayTopics = topicsFor(loadedPlan.days.find((d) => d.date === date), savedLevel);
      const saved = dayTopics[index] ? progress[date]?.subjects?.[topicKey(dayTopics, index)] || {} : {};
      setPlan(loadedPlan);
      setLevel(savedLevel);
      setSubject(saved);
      setSeconds(saved.seconds || 0);
      const code = dayTopics[index]?.s;
      const hasChapter = dayTopics[index]?.ch.length;
      if (code && hasChapter) loadBank(code).then((b) => active && setBank(b)).catch(() => active && setBank({ items: [] }));
      else setBank({ items: [] });
    });
    return () => {
      active = false;
    };
  }, [date, index, kind]);

  useEffect(() => {
    const sub = AppState.addEventListener("change", (next) => {
      appActive.current = next === "active";
      lastTouch.current = Date.now();
    });
    return () => sub.remove();
  }, []);

  // Starts once the questions are on screen: time spent waiting for a download is not study time.
  const counting = focused && plan && bank && !readOnly && !subject.done;
  useEffect(() => {
    if (!counting) return undefined;
    const timer = setInterval(() => {
      if (!appActive.current || Date.now() - lastTouch.current > IDLE_MS) return;
      setSeconds((s) => {
        const next = s + 1;
        if (next % SAVE_EVERY === 0) saveSubject(date, key, { seconds: next });
        return next;
      });
    }, 1000);
    return () => {
      clearInterval(timer);
      saveSubject(date, key, { seconds: secondsRef.current });
    };
  }, [counting, date, key, saveSubject]);

  const patch = useCallback(
    (change) => {
      Haptics.selectionAsync().catch(() => {});
      lastTouch.current = Date.now();
      setSubject((s) => ({ ...s, ...change }));
      saveSubject(date, key, { ...change, seconds: secondsRef.current });
    },
    [date, key, saveSubject]
  );

  const finish = async () => {
    // Show it done at once: on slow phones the save below can take a few seconds.
    Haptics.selectionAsync().catch(() => {});
    setSubject((s) => ({ ...s, done: true }));
    await saveSubject(date, key, { seconds: secondsRef.current });
    const outcome = await finishSubject(plan, level, date, key, today);
    setResult(outcome);
    if (outcome.coins) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  };

  if (!plan || !bank) {
    return (
      <CareerPage>
        <ScreenHeader tone="board" icon="book" title={t("cardTitle")} />
        <View className="items-center py-10">
          <ActivityIndicator color="#17694F" />
        </View>
      </CareerPage>
    );
  }
  if (!topic) {
    return (
      <CareerPage>
        <ScreenHeader tone="board" icon="book" title={t("cardTitle")} />
        <Text className="py-6 text-[15px] font-sg-medium text-sg-muted">{t("noTask")}</Text>
      </CareerPage>
    );
  }

  const name = plan.subjects[topic.s]?.[lang] || topic.s;
  const practised = new Set(subject.practised || []);
  const shownSeconds = Math.min(state.seconds, state.need);

  return (
    <CareerPage>
      <View onTouchStart={() => (lastTouch.current = Date.now())}>
        <ScreenHeader tone="board" icon="book" eyebrow={formatDate(date, lang)} title={name} subtitle={topic.t} />
        {topic.slip ? <Text className="-mt-2 mb-3 text-[13px] font-sg-medium text-sg-muted">{t("slipTest", { text: topic.slip })}</Text> : null}

        {readOnly ? (
          <Text className="mb-3 text-[14px] font-sg-medium text-sg-muted">{t("futureNote")}</Text>
        ) : (
          <View className="mb-4 rounded-[14px] bg-sg-board p-3.5">
            <View className="flex-row items-center justify-between">
              <Text className="text-[14px] font-sg-bold text-[#F4EFE2]">⏱ {formatTime(shownSeconds)} / {formatTime(state.need)}</Text>
              {subject.done ? <Text className="text-[14px] font-sg-bold text-[#F2B632]">{t("subjectDone", { subject: name })}</Text> : null}
            </View>
            <View className="mt-2 h-2 overflow-hidden rounded-full bg-[#1C4336]">
              <View className="h-2 rounded-full bg-[#F2B632]" style={{ width: `${Math.round((shownSeconds / state.need) * 100)}%` }} />
            </View>
            {date < today ? <Text className="mt-2 text-[13px] font-sg-medium text-[#B5C6BB]">{t("pastNote")}</Text> : null}
          </View>
        )}

        {!readOnly ? (
          <View className="mb-4">
            <Check
              label={state.reviseReady || subject.revised ? t("revise") : t("reviseWait", { time: formatTime(Math.min(REVISE_SECONDS, state.need) - state.seconds) })}
              checked={subject.revised}
              disabled={!state.reviseReady}
              onPress={() => patch({ revised: true })}
            />
          </View>
        ) : null}

        {questions.length ? (
          <>
            <Text className="mb-1 text-[18px] font-sg-display text-sg-text">{t("questions")}</Text>
            <Text className="mb-2.5 text-[13px] font-sg-medium text-sg-muted">{t("answersSoon")}</Text>
            {questions.map((item, i) => (
              <QuestionCard
                key={item.id}
                item={item}
                number={i + 1}
                t={t}
                lang={lang}
                practised={practised.has(item.id)}
                canTick={!readOnly && Boolean(subject.revised)}
                onTick={() => patch({ practised: [...practised, item.id] })}
              />
            ))}
          </>
        ) : null}

        {!readOnly && !subject.done ? (
          <Pressable
            onPress={finish}
            disabled={!state.canFinish}
            accessibilityRole="button"
            className={`mt-2 min-h-[52px] items-center justify-center rounded-[14px] px-4 ${state.canFinish ? "bg-[#17694F]" : "bg-[#B5C6BB]"}`}
          >
            <Text className="text-center text-[16px] font-sg-bold text-[#F4EFE2]">
              {state.canFinish
                ? t("finish", { subject: name })
                : !state.allPractised && subject.revised
                  ? t("finishPractise")
                  : t("finishWait", { time: formatTime(state.need - state.seconds) })}
            </Text>
          </Pressable>
        ) : null}

        {result?.dayDone ? (
          <Text className="mt-3 text-center text-[16px] font-sg-bold text-[#9A6400]">
            {result.coins ? `${t("dayDone", { coins: result.coins })} 🪙` : result.problem ? t(PROBLEM_TEXT[result.problem]) : t("dayDoneNoCoins")}
          </Text>
        ) : null}

        <Text className="mt-6 text-center text-[12px] leading-[17px] font-sg-medium text-sg-muted">{t("footer")}</Text>
      </View>
    </CareerPage>
  );
}
