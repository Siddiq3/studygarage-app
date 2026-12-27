import React, { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Alert, Modal, Pressable, ScrollView, Text, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import ScreenHeader from "../../design-system/components/ScreenHeader";
import SGEmptyState from "../../design-system/components/SGEmptyState";
import { buildJobsIndexUrl, buildQuizQuestionsUrl } from "../../utils/quizDataUrl";
import useCareerLanguage from "../career/careerI18n";
import { CareerPage, GoodToKnow } from "../career/careerUi";
import { JOB_EXAMS } from "./jobsData";
import { buildPaper, formatClock, scorePaper } from "./mockTest";
import { markSeen, parseSeenIds } from "../../services/quiz/freshQuestions";
import { recordJobQuiz } from "./useJobStore";
import TopicReport from "./TopicReport";

const LETTERS = ["A", "B", "C", "D"];
const fetchJson = (url) => fetch(url).then((response) => (response.ok ? response.json() : { results: [] }));
// One list per exam, so a second mock test of the same exam starts with questions not used before.
const seenKey = (examId) => `sg_seen_mock:${examId}`;
const readSeen = (examId) => AsyncStorage.getItem(seenKey(examId)).then(parseSeenIds).catch(() => []);
const rememberPaper = async (examId, paper) => {
  const seen = paper.questions.reduce((list, q) => markSeen(list, q.id), await readSeen(examId));
  await AsyncStorage.setItem(seenKey(examId), JSON.stringify(seen));
};

// Palette colours follow the usual exam convention, so students read them without a legend.
const paletteStyle = (q, answers, marked, visited) => {
  if (marked[q.id]) return { bg: "#6B4FA0", text: "#FFFFFF" };
  if (answers[q.id] != null) return { bg: "#1C7C55", text: "#FFFFFF" };
  if (visited[q.id]) return { bg: "#BF3F2B", text: "#FFFFFF" };
  return { bg: "#E4DED2", text: "#14342A" };
};

async function loadPaper(examId, test) {
  const [index, seenIds] = await Promise.all([fetchJson(buildJobsIndexUrl(examId)), readSeen(examId)]);
  const subjects = new Set(test.sections.map((section) => section.subject));
  const topics = (index.results || []).filter((topic) => subjects.has(topic.subject));
  const files = await Promise.all(
    topics.map((topic) =>
      fetchJson(buildQuizQuestionsUrl({ subject: topic.subject, chapter: topic.chapter, chapterSlug: topic.slug, chapterFile: topic.file, jobExamId: examId }))
    )
  );
  const bySubject = {};
  topics.forEach((topic, at) => (bySubject[topic.subject] ||= []).push(files[at].results || []));
  return { paper: buildPaper(test, bySubject, Math.random, seenIds), topics };
}

function Fact({ label, value }) {
  return (
    <View className="mb-3 flex-row justify-between">
      <Text className="flex-1 pr-3 text-[15px] font-sg-medium text-sg-muted">{label}</Text>
      <Text className="max-w-[55%] text-right text-[15px] font-sg-bold text-sg-text">{value}</Text>
    </View>
  );
}

export default function MockTestScreen({ navigation, route }) {
  const { examId, testId, stateBoard } = route?.params || {};
  const { t } = useCareerLanguage(stateBoard);
  const insets = useSafeAreaInsets();
  const exam = JOB_EXAMS.find((item) => item.id === examId);
  const test = exam?.mockTests?.find((item) => item.id === testId);

  const [phase, setPhase] = useState("loading");
  const [paper, setPaper] = useState(null);
  const [topics, setTopics] = useState([]);
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState({});
  const [marked, setMarked] = useState({});
  const [visited, setVisited] = useState({});
  const [showPalette, setShowPalette] = useState(false);
  const [showSolutions, setShowSolutions] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [result, setResult] = useState(null);
  const startedAt = useRef(0);
  const answersRef = useRef(answers);
  answersRef.current = answers;

  useEffect(() => {
    if (!test) return;
    let active = true;
    loadPaper(examId, test)
      .then((loaded) => {
        if (!active) return;
        setTopics(loaded.topics);
        setPaper(loaded.paper);
        setPhase(loaded.paper ? "intro" : "unavailable");
      })
      .catch(() => active && setPhase("unavailable"));
    return () => {
      active = false;
    };
  }, [examId, test]);

  const finish = () => {
    const scored = scorePaper(paper, answersRef.current);
    const timeTaken = Math.min(Date.now() - startedAt.current, paper.minutes * 60000);
    setResult({ ...scored, timeTaken });
    setPhase("done");
    recordJobQuiz(examId, {
      kind: "mock",
      testId,
      score: scored.score,
      max: scored.max,
      correct: scored.correct,
      incorrect: scored.wrong,
      skipped: scored.skipped,
      // Per-topic results feed the strengths and weak topics report.
      topics: scored.chapters.map(({ subject, chapter, correct, total }) => ({ subject, chapter, correct, total })),
    });
  };
  const finishRef = useRef(finish);
  finishRef.current = finish;

  // The deadline is fixed at the start, so time keeps running while the app is in the background.
  const remaining = phase === "running" ? startedAt.current + paper.minutes * 60000 - now : 0;
  useEffect(() => {
    if (phase !== "running") return undefined;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [phase]);
  useEffect(() => {
    if (phase === "running" && remaining <= 0) finishRef.current();
  }, [phase, remaining]);

  useEffect(
    () =>
      navigation.addListener("beforeRemove", (event) => {
        if (phase !== "running") return;
        event.preventDefault();
        Alert.alert(t("Leave the test?"), t("Your answers will not be saved."), [
          { text: t("Stay"), style: "cancel" },
          { text: t("Leave"), style: "destructive", onPress: () => navigation.dispatch(event.data.action) },
        ]);
      }),
    [navigation, phase, t]
  );

  const goTo = (at) => {
    setVisited((value) => ({ ...value, [paper.questions[at].id]: true }));
    setCurrent(at);
    setShowPalette(false);
  };

  const start = () => {
    startedAt.current = Date.now();
    setNow(startedAt.current);
    setVisited({ [paper.questions[0].id]: true });
    setPhase("running");
    rememberPaper(examId, paper).catch(() => {});
  };

  const confirmSubmit = () => {
    const left = paper.questions.filter((q) => answers[q.id] == null).length;
    Alert.alert(t("Submit the test?"), left ? t("{count} questions are not answered.", { count: left }) : t("You have answered every question."), [
      { text: t("Keep going"), style: "cancel" },
      { text: t("Submit"), onPress: finish },
    ]);
  };

  if (!test) {
    return (
      <CareerPage>
        <ScreenHeader tone="teal" title={t("Mock test")} />
        <SGEmptyState title={t("Test not found")} subtitle={t("Go back and pick another one.")} />
      </CareerPage>
    );
  }

  if (phase === "loading" || phase === "unavailable") {
    return (
      <CareerPage>
        <ScreenHeader tone="teal" icon="timer" eyebrow={exam.name} title={t("Mock test")} subtitle={t(test.title)} />
        {phase === "loading" ? (
          <ActivityIndicator color="#0F6E78" style={{ marginVertical: 24 }} />
        ) : (
          <SGEmptyState
            title={t("This mock test is coming soon")}
            subtitle={t("A full paper needs enough checked questions in every section. We publish questions only after their answers pass a check.")}
          />
        )}
      </CareerPage>
    );
  }

  if (phase === "intro") {
    return (
      <CareerPage>
        <ScreenHeader tone="teal" icon="timer" eyebrow={exam.name} title={t("Mock test")} subtitle={t(test.title)} />
        <View className="mb-4 rounded-[18px] bg-sg-surface p-4 pb-1">
          <Fact label={t("Questions")} value={String(paper.questions.length)} />
          <Fact label={t("Time")} value={t("{minutes} minutes", { minutes: paper.minutes })} />
          <Fact label={t("Each correct answer")} value={`+${paper.marks}`} />
          <Fact label={t("Each wrong answer")} value={paper.negative ? `-${paper.negative}` : t("No negative marks")} />
          {paper.sections.map((section) => (
            <Fact key={section.subject} label={t(section.subject)} value={String(section.count)} />
          ))}
        </View>
        <GoodToKnow
          title={t("How it works")}
          text={t("The timer starts when you tap Start and keeps running if you leave the app. The test submits itself when time runs out. Unanswered questions get no marks and lose no marks.")}
        />
        <GoodToKnow title={t("Good to know")} text={t("Original practice questions, written and checked by AI. These are not past exam questions.")} />
        <Pressable onPress={start} accessibilityRole="button" className="mt-1 min-h-[56px] items-center justify-center rounded-[16px] bg-[#F2B632] px-4">
          <Text className="text-[17px] font-sg-bold text-[#14342A]">{t("Start test")}</Text>
        </Pressable>
      </CareerPage>
    );
  }

  if (phase === "done") {
    const minutesTaken = formatClock(result.timeTaken);
    const practise = (chapter) => {
      const topic = topics.find((item) => item.subject === chapter.subject && item.chapter === chapter.chapter);
      if (!topic) return;
      navigation.navigate("Quiz", { stateBoard, subject: topic.subject, chapter: topic.chapter, chapterSlug: topic.slug, chapterFile: topic.file, jobExamId: examId });
    };
    return (
      <CareerPage>
        <ScreenHeader tone="teal" icon="trophy" eyebrow={`${exam.name} · ${t(test.title)}`} title={t("Your result")} />
        <View className="mb-4 rounded-[22px] bg-sg-board p-5">
          <Text className="text-[15px] font-sg-semibold text-[#B5C6BB]">{t("Score")}</Text>
          <Text className="text-[44px] leading-[54px] font-sg-display text-[#F2B632]">
            {result.score} <Text className="text-[22px] text-[#F4EFE2]">/ {result.max}</Text>
          </Text>
          <View className="mt-3 flex-row justify-between">
            {[
              [t("Correct"), result.correct],
              [t("Wrong"), result.wrong],
              [t("Skipped"), result.skipped],
              [t("Time"), minutesTaken],
            ].map(([label, value]) => (
              <View key={label}>
                <Text className="text-[13px] font-sg-medium text-[#B5C6BB]">{label}</Text>
                <Text className="text-[18px] font-sg-bold text-[#F4EFE2]">{value}</Text>
              </View>
            ))}
          </View>
        </View>

        <Text className="mb-2.5 text-[20px] leading-[28px] font-sg-display text-sg-text">{t("By section")}</Text>
        <View className="mb-5 overflow-hidden rounded-[18px] bg-sg-surface">
          {result.sections.map((section, at) => (
            <View key={section.subject} className={`px-4 py-3 ${at ? "border-t border-sg-border" : ""}`}>
              <View className="flex-row justify-between">
                <Text className="flex-1 pr-2 text-[15px] font-sg-bold text-sg-text">{t(section.subject)}</Text>
                <Text className="text-[15px] font-sg-bold text-sg-text">
                  {section.score} / {section.max}
                </Text>
              </View>
              <Text className="text-[13px] font-sg-medium text-sg-muted">
                {t("{correct} correct, {wrong} wrong, {skipped} skipped", section)}
              </Text>
            </View>
          ))}
        </View>

        {result.weakChapters.length ? (
          <>
            <Text className="mb-2.5 text-[20px] leading-[28px] font-sg-display text-sg-text">{t("Practise these next")}</Text>
            {result.weakChapters.map((chapter) => (
              <Pressable
                key={`${chapter.subject}-${chapter.chapter}`}
                onPress={() => practise(chapter)}
                accessibilityRole="button"
                className="mb-2 min-h-[64px] flex-row items-center rounded-[18px] bg-sg-surface px-4 py-3 active:bg-sg-bg2"
              >
                <View className="flex-1 pr-2">
                  <Text className="text-[16px] font-sg-display text-sg-text">{chapter.chapter}</Text>
                  <Text className="text-[13px] font-sg-medium text-sg-muted">
                    {t("{correct} of {total} correct", chapter)} · {t(chapter.subject)}
                  </Text>
                </View>
                <Ionicons name="play-circle" size={30} color="#0F6E78" />
              </Pressable>
            ))}
            <View className="h-3" />
          </>
        ) : null}

        <Text className="mb-2.5 text-[20px] leading-[28px] font-sg-display text-sg-text">{t("Strong and weak topics")}</Text>
        <TopicReport chapters={result.chapters} t={t} subjectName={t} />

        <Pressable
          onPress={() => setShowSolutions((value) => !value)}
          accessibilityRole="button"
          className="mb-3 min-h-[52px] items-center justify-center rounded-[16px] border border-sg-border px-4"
        >
          <Text className="text-[15px] font-sg-bold text-[#0F6E78]">{t(showSolutions ? "Hide solutions" : "Show solutions")}</Text>
        </Pressable>
        {showSolutions
          ? paper.questions.map((q, at) => {
              const given = answers[q.id];
              const color = given == null ? "#5F6A63" : given === q.answer ? "#1C7C55" : "#BF3F2B";
              return (
                <View key={q.id} className="mb-2.5 rounded-[18px] bg-sg-surface p-4">
                  <Text className="text-[13px] font-sg-bold text-sg-muted">
                    {at + 1}. {t(q.section)}
                  </Text>
                  <Text className="mt-1 text-[16px] leading-[24px] font-sg-semibold text-sg-text">{q.question}</Text>
                  <Text className="mt-2 text-[14px] font-sg-bold" style={{ color }}>
                    {t("Your answer")}: {given ?? t("Not answered")}
                  </Text>
                  <Text className="text-[14px] font-sg-bold text-[#1C7C55]">
                    {t("Correct answer")}: {q.answer}
                  </Text>
                  {q.explanation ? <Text className="mt-1 text-[14px] leading-[21px] font-sg-medium text-sg-text">{q.explanation}</Text> : null}
                </View>
              );
            })
          : null}
        <Pressable onPress={() => navigation.goBack()} accessibilityRole="button" className="mt-2 min-h-[56px] items-center justify-center rounded-[16px] bg-[#F2B632] px-4">
          <Text className="text-[17px] font-sg-bold text-[#14342A]">{t("Done")}</Text>
        </Pressable>
      </CareerPage>
    );
  }

  // Running: no ads and no banner, like the real exam hall.
  const q = paper.questions[current];
  const isLast = current === paper.questions.length - 1;
  const lowTime = remaining < 5 * 60000;
  const answeredCount = Object.keys(answers).length;

  return (
    <View className="flex-1 bg-sg-bg" style={{ paddingTop: insets.top, paddingBottom: Math.max(insets.bottom, 8) }}>
      <View className="flex-row items-center bg-sg-board px-4 py-3">
        <View className="flex-1">
          <Text className="text-[13px] font-sg-semibold text-[#B5C6BB]">{t("Time left")}</Text>
          <Text className="text-[26px] leading-[32px] font-sg-display" style={{ color: lowTime ? "#FF8A73" : "#F2B632" }} accessibilityLiveRegion="polite">
            {formatClock(remaining)}
          </Text>
        </View>
        <Pressable
          onPress={() => setShowPalette(true)}
          accessibilityRole="button"
          accessibilityLabel={t("All questions")}
          className="mr-2 min-h-[44px] flex-row items-center rounded-[12px] bg-[#1C4336] px-3"
        >
          <Ionicons name="grid" size={16} color="#F4EFE2" />
          <Text className="ml-1.5 text-[14px] font-sg-bold text-[#F4EFE2]">
            {answeredCount}/{paper.questions.length}
          </Text>
        </Pressable>
        <Pressable onPress={confirmSubmit} accessibilityRole="button" className="min-h-[44px] justify-center rounded-[12px] bg-[#F2B632] px-4">
          <Text className="text-[15px] font-sg-bold text-[#14342A]">{t("Submit")}</Text>
        </Pressable>
      </View>

      {paper.sections.length > 1 ? (
        // Every section stays in view (no sideways scroll), like the section list on a real exam screen.
        <View className="flex-row flex-wrap border-b border-sg-border bg-sg-surface px-3 pb-1 pt-2">
          {paper.sections.map((section) => {
            const first = paper.questions.findIndex((item) => item.section === section.subject);
            const active = q.section === section.subject;
            const done = paper.questions.filter((item) => item.section === section.subject && answers[item.id] != null).length;
            return (
              <Pressable
                key={section.subject}
                onPress={() => goTo(first)}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                className={`mb-1.5 mr-1.5 min-h-[40px] justify-center rounded-full px-3.5 ${active ? "bg-[#0F6E78]" : "bg-sg-bg2"}`}
              >
                <Text className={`text-[13px] font-sg-bold ${active ? "text-[#F4EFE2]" : "text-sg-text"}`}>
                  {t(section.subject)} · {done}/{section.count}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      <ScrollView className="flex-1" contentContainerStyle={{ padding: 16 }}>
        <Text className="text-[13px] font-sg-bold text-sg-muted">
          {t("Question {number} of {total}", { number: current + 1, total: paper.questions.length })} · {t(q.section)}
        </Text>
        <Text className="mb-4 mt-2 text-[18px] leading-[27px] font-sg-semibold text-sg-text">{q.question}</Text>
        {q.options.map((option, at) => {
          const chosen = answers[q.id] === option;
          return (
            <Pressable
              key={option}
              onPress={() => setAnswers((value) => ({ ...value, [q.id]: option }))}
              accessibilityRole="radio"
              accessibilityState={{ checked: chosen }}
              className={`mb-2.5 min-h-[56px] flex-row items-center rounded-[16px] border-2 px-4 py-3 ${chosen ? "border-[#0F6E78] bg-[#DCEDEF]" : "border-transparent bg-sg-surface"}`}
            >
              <Text className={`mr-3 text-[15px] font-sg-bold ${chosen ? "text-[#0F6E78]" : "text-sg-muted"}`}>{LETTERS[at]}</Text>
              <Text className="flex-1 text-[16px] leading-[23px] font-sg-medium text-sg-text">{option}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <View className="border-t border-sg-border px-4 pt-3">
        <View className="mb-2 flex-row">
          <Pressable
            onPress={() => setMarked((value) => ({ ...value, [q.id]: !value[q.id] }))}
            accessibilityRole="switch"
            accessibilityState={{ checked: Boolean(marked[q.id]) }}
            className="mr-2 min-h-[46px] flex-1 flex-row items-center justify-center rounded-[14px] bg-sg-surface"
          >
            <Ionicons name={marked[q.id] ? "flag" : "flag-outline"} size={16} color="#6B4FA0" />
            <Text className="ml-1.5 text-[14px] font-sg-bold text-[#6B4FA0]">{t(marked[q.id] ? "Marked" : "Mark for review")}</Text>
          </Pressable>
          <Pressable
            disabled={answers[q.id] == null}
            onPress={() =>
              setAnswers((value) => {
                const { [q.id]: _cleared, ...rest } = value;
                return rest;
              })
            }
            accessibilityRole="button"
            className="min-h-[46px] flex-1 items-center justify-center rounded-[14px] bg-sg-surface"
          >
            <Text className={`text-[14px] font-sg-bold ${answers[q.id] == null ? "text-sg-muted" : "text-sg-text"}`}>{t("Clear answer")}</Text>
          </Pressable>
        </View>
        <View className="flex-row">
          <Pressable
            disabled={current === 0}
            onPress={() => goTo(current - 1)}
            accessibilityRole="button"
            className="mr-2 min-h-[52px] flex-1 items-center justify-center rounded-[14px] border border-sg-border"
          >
            <Text className={`text-[15px] font-sg-bold ${current === 0 ? "text-sg-muted" : "text-sg-text"}`}>{t("Previous")}</Text>
          </Pressable>
          <Pressable
            onPress={() => (isLast ? confirmSubmit() : goTo(current + 1))}
            accessibilityRole="button"
            className="min-h-[52px] flex-[2] items-center justify-center rounded-[14px] bg-[#0F6E78]"
          >
            <Text className="text-[15px] font-sg-bold text-[#F4EFE2]">{t(isLast ? "Submit" : "Next")}</Text>
          </Pressable>
        </View>
      </View>

      <Modal visible={showPalette} transparent animationType="slide" onRequestClose={() => setShowPalette(false)}>
        <Pressable className="flex-1 bg-black/40" onPress={() => setShowPalette(false)} accessibilityLabel={t("Close")} />
        <View className="max-h-[75%] rounded-t-[24px] bg-sg-bg px-4 pt-4" style={{ paddingBottom: Math.max(insets.bottom, 16) }}>
          <Text className="mb-2 text-[20px] font-sg-display text-sg-text">{t("All questions")}</Text>
          <View className="mb-3 flex-row flex-wrap">
            {[
              ["#1C7C55", t("Answered")],
              ["#6B4FA0", t("Marked for review")],
              ["#BF3F2B", t("Not answered")],
              ["#E4DED2", t("Not visited")],
            ].map(([color, label]) => (
              <View key={label} className="mb-1 mr-3 flex-row items-center">
                <View className="mr-1.5 h-3 w-3 rounded-full" style={{ backgroundColor: color }} />
                <Text className="text-[13px] font-sg-medium text-sg-text">{label}</Text>
              </View>
            ))}
          </View>
          <ScrollView>
            {paper.sections.map((section) => (
              <View key={section.subject} className="mb-3">
                <Text className="mb-1.5 text-[14px] font-sg-bold text-sg-muted">{t(section.subject)}</Text>
                <View className="flex-row flex-wrap">
                  {paper.questions.map((item, at) => {
                    if (item.section !== section.subject) return null;
                    const style = paletteStyle(item, answers, marked, visited);
                    return (
                      <Pressable
                        key={item.id}
                        onPress={() => goTo(at)}
                        accessibilityRole="button"
                        accessibilityLabel={t("Question {number} of {total}", { number: at + 1, total: paper.questions.length })}
                        className={`mb-2 mr-2 h-11 w-11 items-center justify-center rounded-[12px] ${at === current ? "border-2 border-[#14342A]" : ""}`}
                        style={{ backgroundColor: style.bg }}
                      >
                        <Text className="text-[14px] font-sg-bold" style={{ color: style.text }}>
                          {at + 1}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ))}
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}
