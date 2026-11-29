import React, { useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Alert, Image, Modal, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import ScreenHeader from "../../design-system/components/ScreenHeader";
import SGEmptyState from "../../design-system/components/SGEmptyState";
import BannerAdComponent from "../../../BannerAd";
import useInterstitialAd from "../../../InterstitialAdComponent";
import useCareerLanguage from "../career/careerI18n";
import { CareerPage } from "../career/careerUi";
import { formatClock, scorePaper } from "../jobs/mockTest";
import TopicReport from "../jobs/TopicReport";
import { QUALIFY_PERCENT, SETS, buildNmmsPaper, guide, loadNmmsSource, onlyPart, paperLanguages, scoreParts, translator } from "./nmmsPaper";
import { loadProfile, profileProblem, saveProfile } from "./studentProfile";

// Exam convention colours, so students read the question grid without a legend.
const COLORS = { answered: "#1C7C55", review: "#6B4FA0", seen: "#BF3F2B", notSeen: "#E4DED2" };
const paletteStyle = (q, answers, marked, visited) => {
  if (marked[q.id]) return { bg: COLORS.review, text: "#FFFFFF" };
  if (answers[q.id] != null) return { bg: COLORS.answered, text: "#FFFFFF" };
  if (visited[q.id]) return { bg: COLORS.seen, text: "#FFFFFF" };
  return { bg: COLORS.notSeen, text: "#14342A" };
};
const attemptKey = (test) => `nmms_attempt_${test.id}`;
// Anonymous count of tests started and finished: only the test id and the event leave the phone.
const COUNT_URL = (process.env.EXPO_PUBLIC_REDEEM_API_URL || "").replace(/\/api\/redeem$/, "/api/nmms-count");
const countEvent = (test, event) => {
  if (!COUNT_URL.endsWith("/api/nmms-count")) return;
  fetch(COUNT_URL, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ test: test.id, event }) }).catch(() => {});
};
// The app stores the class as "8thClass"; students should see "8th Class".
const readableClass = (value = "") => String(value).trim().replace(/^(\d+)(st|nd|rd|th)\s*class$/i, "$1$2 Class");

function Chip({ label, selected, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      className={`mr-2 min-h-[44px] min-w-[52px] items-center justify-center rounded-[12px] border-2 px-4 ${selected ? "border-[#0F6E78] bg-[#DCEDEF]" : "border-sg-border"}`}
    >
      <Text className={`text-[16px] font-sg-bold ${selected ? "text-[#0F6E78]" : "text-sg-text"}`}>{label}</Text>
    </Pressable>
  );
}

function Field({ label, value, onChangeText, keyboardType, maxLength }) {
  return (
    <View className="mb-3">
      <Text className="mb-1 text-[14px] font-sg-bold text-sg-text">{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        keyboardType={keyboardType}
        maxLength={maxLength}
        accessibilityLabel={label}
        className="min-h-[50px] rounded-[12px] border-2 border-sg-border bg-white px-3.5 text-[16px] font-sg-medium text-sg-text"
      />
    </View>
  );
}

function NumberBox({ number, color, dark }) {
  return (
    <View className="mr-2 h-9 w-9 items-center justify-center rounded-[10px]" style={{ backgroundColor: color }}>
      <Text className="text-[13px] font-sg-bold" style={{ color: dark ? "#14342A" : "#FFFFFF" }}>
        {number}
      </Text>
    </View>
  );
}

// Step 3 picture: one option chosen, exactly as it looks in the exam.
function AnswerDemo({ t }) {
  return (
    <View className="mt-2">
      {[
        ["1", "42", false],
        ["2", "40", true],
      ].map(([n, value, chosen]) => (
        <View key={n} className={`mb-1.5 flex-row items-center rounded-[12px] border-2 px-3 py-2 ${chosen ? "border-[#0F6E78] bg-[#DCEDEF]" : "border-sg-border bg-white"}`}>
          <View className={`mr-2.5 h-7 w-7 items-center justify-center rounded-full border-2 ${chosen ? "border-[#0F6E78] bg-[#0F6E78]" : "border-sg-border"}`}>
            <Text className={`text-[13px] font-sg-bold ${chosen ? "text-[#F4EFE2]" : "text-sg-muted"}`}>{n}</Text>
          </View>
          <Text className="text-[15px] font-sg-semibold text-sg-text">{value}</Text>
          {chosen ? <Text className="ml-2 text-[13px] font-sg-bold text-[#0F6E78]">{t("demoChosen")}</Text> : null}
        </View>
      ))}
    </View>
  );
}

// Step 6 picture: the colour legend with real number boxes.
function LegendDemo({ t }) {
  return (
    <View className="mt-1">
      {[
        [12, COLORS.answered, "legendAnswered", false],
        [13, COLORS.seen, "legendSeen", false],
        [14, COLORS.review, "legendReview", false],
        [15, COLORS.notSeen, "legendNotSeen", true],
      ].map(([n, color, label, dark]) => (
        <View key={n} className="mb-1.5 flex-row items-center">
          <NumberBox number={n} color={color} dark={dark} />
          <Text className="flex-1 text-[14px] font-sg-medium text-sg-text">{t(label)}</Text>
        </View>
      ))}
    </View>
  );
}

// Figure questions (most of MAT): white card like the printed page, tap to see it full width.
function Figure({ uri, ratio, onOpen, hint }) {
  return (
    <Pressable onPress={onOpen} accessibilityRole="imagebutton" accessibilityLabel={hint} className="mb-3 overflow-hidden rounded-[14px] border border-sg-border bg-white p-2">
      <Image source={{ uri }} style={{ width: "100%", aspectRatio: ratio }} resizeMode="contain" />
      <Text className="mt-1 text-center text-[12px] font-sg-medium text-sg-muted">{hint}</Text>
    </Pressable>
  );
}

export default function NmmsExamScreen({ navigation, route }) {
  const test = route?.params?.test;
  const { lang: appLang } = useCareerLanguage("Andhra Pradesh");
  const insets = useSafeAreaInsets();
  const { showAd } = useInterstitialAd();

  const [phase, setPhase] = useState("loading");
  const [source, setSource] = useState(null);
  const [name, setName] = useState("");
  const [saved, setSaved] = useState(null);
  const [profile, setProfile] = useState(null);
  const [draft, setDraft] = useState(null);
  const [problem, setProblem] = useState(null);
  const [choice, setChoice] = useState({ set: "A", lang: "en" });
  const [mode, setMode] = useState("full");
  const [agreed, setAgreed] = useState(false);
  const [partAt, setPartAt] = useState(0);
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState({});
  const [marked, setMarked] = useState({});
  const [visited, setVisited] = useState({});
  const [showPalette, setShowPalette] = useState(false);
  const [showDirections, setShowDirections] = useState(true);
  const [zoom, setZoom] = useState(null);
  const [answerView, setAnswerView] = useState(null);
  const [now, setNow] = useState(Date.now());
  const [result, setResult] = useState(null);
  const startedAt = useRef(0);
  const answersRef = useRef(answers);
  answersRef.current = answers;

  const t = useMemo(() => translator(choice.lang), [choice.lang]);
  const paper = useMemo(() => (source ? buildNmmsPaper(source, choice.set, choice.lang) : null), [source, choice]);
  // "Part II only" is the same booklet cut to one part, so numbering stays 91–180.
  const exam = useMemo(() => (paper && mode !== "full" ? onlyPart(paper, mode) : paper), [paper, mode]);
  const sectionById = useMemo(() => Object.fromEntries((exam?.sections || []).map((section) => [section.id, section])), [exam]);

  useEffect(() => {
    if (!test) return undefined;
    let active = true;
    Promise.all([loadNmmsSource(test.file), AsyncStorage.getItem("userName"), AsyncStorage.getItem(attemptKey(test)), loadProfile(), AsyncStorage.getItem("classValue")])
      .then(([loaded, userName, attempt, stored, classValue]) => {
        if (!active) return;
        const languages = loaded ? paperLanguages(loaded).map((item) => item.key) : [];
        if (!languages.length) return setPhase("unavailable");
        setSource(loaded);
        setName((userName || "").trim());
        setChoice({ set: "A", lang: languages.includes(appLang) ? appLang : languages[0] });
        setSaved(attempt ? JSON.parse(attempt) : null);
        // Details are asked once, before the first test; later visits show them with a Change button.
        if (stored) {
          setProfile(stored);
          setPhase("intro");
        } else {
          setDraft({ name: (userName || "").trim(), className: readableClass(classValue), school: "" });
          setPhase("details");
        }
      })
      .catch(() => active && setPhase("unavailable"));
    return () => {
      active = false;
    };
  }, [test]); // eslint-disable-line react-hooks/exhaustive-deps -- language is picked once, on load

  // Keep the attempt on the phone, so an app that closes by mistake can carry on ("Continue").
  useEffect(() => {
    if (phase !== "running" && phase !== "break") return;
    const attempt = { set: choice.set, lang: choice.lang, mode, partAt, startedAt: startedAt.current, phase, current, answers, marked, visited };
    AsyncStorage.setItem(attemptKey(test), JSON.stringify(attempt)).catch(() => {});
  }, [phase, choice, mode, partAt, current, answers, marked, visited, test]);

  const part = exam?.parts[partAt];
  const isLastPart = exam ? partAt === exam.parts.length - 1 : true;

  const finish = () => {
    const scored = scorePaper(exam, answersRef.current);
    setResult({ ...scored, parts: scoreParts(exam, answersRef.current) });
    setPhase("done");
    AsyncStorage.removeItem(attemptKey(test)).catch(() => {});
    countEvent(test, "finished");
    // The only full-screen ad: after the exam, never during it.
    showAd();
  };
  const endPart = () => (isLastPart ? finish() : setPhase("break"));
  const endPartRef = useRef(endPart);
  endPartRef.current = endPart;

  // The deadline is fixed when a part starts, so time keeps running in the background and while the app is closed.
  const remaining = phase === "running" ? startedAt.current + part.minutes * 60000 - now : 0;
  useEffect(() => {
    if (phase !== "running") return undefined;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [phase]);
  useEffect(() => {
    if (phase === "running" && remaining <= 0) endPartRef.current();
  }, [phase, remaining]);

  useEffect(
    () =>
      navigation.addListener("beforeRemove", (event) => {
        if (phase !== "running" && phase !== "break") return;
        event.preventDefault();
        Alert.alert(t("leaveTitle"), t("leaveBody"), [
          { text: t("stay"), style: "cancel" },
          { text: t("leave"), style: "destructive", onPress: () => navigation.dispatch(event.data.action) },
        ]);
      }),
    [navigation, phase, t]
  );

  const goTo = (at) => {
    setVisited((value) => ({ ...value, [exam.questions[at].id]: true }));
    setCurrent(at);
    setShowPalette(false);
  };

  const startPart = (at) => {
    const next = exam.parts[at];
    if (at === 0) countEvent(test, "started");
    startedAt.current = Date.now();
    setNow(startedAt.current);
    setPartAt(at);
    setVisited((value) => ({ ...value, [exam.questions[next.first].id]: true }));
    setCurrent(next.first);
    setPhase("running");
  };

  const resume = () => {
    setChoice({ set: saved.set, lang: saved.lang });
    setMode(saved.mode);
    setPartAt(saved.partAt);
    setCurrent(saved.current);
    setAnswers(saved.answers);
    setMarked(saved.marked);
    setVisited(saved.visited);
    startedAt.current = saved.startedAt;
    setNow(Date.now());
    setSaved(null);
    setPhase(saved.phase);
  };

  const startOver = () => {
    AsyncStorage.removeItem(attemptKey(test)).catch(() => {});
    setSaved(null);
  };

  const confirmSubmit = () => {
    const left = exam.questions.slice(part.first, part.first + part.count).filter((q) => answers[q.id] == null).length;
    Alert.alert(t("submitTitle", { part: part.name }), left ? t("submitLeft", { count: left }) : t("submitAll"), [
      { text: t("keep"), style: "cancel" },
      { text: t("submit"), onPress: endPart },
    ]);
  };

  if (!test || phase === "unavailable") {
    return (
      <CareerPage>
        <ScreenHeader tone="teal" icon="timer" eyebrow="NMMS" title={t("title")} subtitle={test?.title} />
        <SGEmptyState title={t("soonTitle")} subtitle={t("soonBody")} />
      </CareerPage>
    );
  }

  if (phase === "loading") {
    return (
      <CareerPage>
        <ScreenHeader tone="teal" icon="timer" eyebrow="NMMS" title={t("title")} subtitle={test.title} />
        <ActivityIndicator color="#0F6E78" style={{ marginVertical: 24 }} />
      </CareerPage>
    );
  }

  if (phase === "details") {
    const set = (key) => (value) => {
      setProblem(null);
      setDraft((current) => ({ ...current, [key]: value }));
    };
    const submitDetails = () => {
      const issue = profileProblem(draft);
      if (issue) return setProblem(issue);
      saveProfile(draft).then((next) => {
        setProfile(next);
        setPhase("intro");
      });
    };
    return (
      <CareerPage>
        <ScreenHeader tone="teal" icon="person" eyebrow="NMMS" title={t("detailsTitle")} subtitle={t("detailsBody")} />
        <View className="mb-4 flex-row">
          {paperLanguages(source).map((item) => (
            <Chip key={item.key} label={item.label} selected={choice.lang === item.key} onPress={() => setChoice((value) => ({ ...value, lang: item.key }))} />
          ))}
        </View>
        <View className="mb-3 rounded-[18px] bg-sg-surface p-4">
          <Field label={t("fName")} value={draft.name} onChangeText={set("name")} maxLength={60} />
          <Field label={t("fClass")} value={draft.className} onChangeText={set("className")} maxLength={30} />
          <Field label={t("fSchool")} value={draft.school} onChangeText={set("school")} maxLength={120} />
        </View>
        <Text className="mb-3 text-[13px] leading-[20px] font-sg-medium text-sg-muted">{t("privacyNote")}</Text>
        {problem ? (
          <Text accessibilityLiveRegion="polite" className="mb-3 text-[14px] font-sg-bold text-[#BF3F2B]">
            {t(problem)}
          </Text>
        ) : null}
        <Pressable onPress={submitDetails} accessibilityRole="button" className="mb-2 min-h-[56px] items-center justify-center rounded-[16px] bg-[#F2B632] px-4">
          <Text className="text-[17px] font-sg-bold text-[#14342A]">{t("saveDetails")}</Text>
        </Pressable>
      </CareerPage>
    );
  }

  if (phase === "intro") {
    const totalHours = paper.parts.reduce((sum, item) => sum + item.minutes, 0) / 60;
    const modes = [{ id: "full", label: t("modeFull"), info: t("modeFullInfo", { count: paper.questions.length, hours: totalHours }) }].concat(
      paper.parts.map((item) => ({ id: item.id, label: item.name, info: t("modePartInfo", { count: item.count, minutes: item.minutes }) }))
    );
    const savedPart = saved ? (saved.mode === "full" ? paper.parts[saved.partAt] : paper.parts.find((item) => item.id === saved.mode)) : null;
    return (
      <CareerPage>
        <ScreenHeader tone="teal" icon="timer" eyebrow="NMMS" title={t("title")} subtitle={test.title} />

        {saved && savedPart ? (
          <View className="mb-4 rounded-[18px] bg-sg-board p-4">
            <Text className="text-[17px] leading-[24px] font-sg-display text-[#F4EFE2]">{t("resumeTitle", { part: savedPart.name })}</Text>
            <Text className="mt-1 text-[14px] leading-[21px] font-sg-medium text-[#B5C6BB]">{t("resumeBody")}</Text>
            <View className="mt-3 flex-row">
              <Pressable onPress={resume} accessibilityRole="button" className="mr-2 min-h-[48px] flex-1 items-center justify-center rounded-[14px] bg-[#F2B632] px-3">
                <Text className="text-[16px] font-sg-bold text-[#14342A]">{t("resume")}</Text>
              </Pressable>
              <Pressable onPress={startOver} accessibilityRole="button" className="min-h-[48px] items-center justify-center rounded-[14px] border border-[#F4EFE2]/30 px-4">
                <Text className="text-[15px] font-sg-bold text-[#F4EFE2]">{t("startOver")}</Text>
              </Pressable>
            </View>
          </View>
        ) : null}

        {profile ? (
          <View className="mb-4 flex-row items-center rounded-[16px] bg-sg-surface px-4 py-3">
            <Ionicons name="person-circle" size={28} color="#0F6E78" />
            <Text className="ml-3 flex-1 text-[14px] leading-[20px] font-sg-semibold text-sg-text" numberOfLines={2}>
              {profile.name} · {profile.className} · {profile.school}
            </Text>
            <Pressable
              onPress={() => {
                setDraft(profile);
                setPhase("details");
              }}
              accessibilityRole="button"
              className="ml-2 min-h-[40px] justify-center rounded-[10px] border border-sg-border px-3"
            >
              <Text className="text-[14px] font-sg-bold text-[#0F6E78]">{t("changeDetails")}</Text>
            </Pressable>
          </View>
        ) : null}

        <Text className="mb-2 text-[14px] font-sg-bold text-sg-muted">{t("language")}</Text>
        <View className="mb-4 flex-row">
          {paperLanguages(source).map((item) => (
            <Chip key={item.key} label={item.label} selected={choice.lang === item.key} onPress={() => setChoice((value) => ({ ...value, lang: item.key }))} />
          ))}
        </View>

        <View className="mb-4 rounded-[18px] bg-sg-surface p-4">
          <Text className="mb-3 text-[20px] leading-[28px] font-sg-display text-sg-text">{name ? t("greeting", { name }) : t("greetingNoName")}</Text>
          {guide(choice.lang, paper).map((step, at) => (
            <View key={step.title} className={`flex-row py-3 ${at ? "border-t border-sg-border" : ""}`}>
              <View className="mr-3 h-8 w-8 items-center justify-center rounded-full bg-[#0F6E78]">
                <Text className="text-[15px] font-sg-bold text-[#F4EFE2]">{at + 1}</Text>
              </View>
              <View className="flex-1">
                <Text className="text-[16px] leading-[23px] font-sg-bold text-sg-text">{step.title}</Text>
                {step.body ? <Text className="mt-0.5 text-[15px] leading-[23px] font-sg-medium text-sg-text">{step.body}</Text> : null}
                {step.demo === "answer" ? <AnswerDemo t={t} /> : null}
                {step.demo === "legend" ? <LegendDemo t={t} /> : null}
                {step.after ? <Text className="mt-1 text-[14px] leading-[21px] font-sg-medium text-sg-muted">{step.after}</Text> : null}
              </View>
            </View>
          ))}
          <View className="mt-2 rounded-[14px] bg-[#FBF3DC] p-3.5">
            <Text className="mb-1 text-[16px] font-sg-bold text-[#7A5A12]">{t("tipsTitle")}</Text>
            <Text className="text-[14px] leading-[22px] font-sg-medium text-[#4A3A12]">{t("tips")}</Text>
          </View>
        </View>

        <View className="mb-4 rounded-[18px] bg-sg-surface p-4">
          <Text className="mb-2 text-[15px] font-sg-bold text-sg-text">{t("choose")}</Text>
          {modes.map((item) => {
            const selected = mode === item.id;
            return (
              <Pressable
                key={item.id}
                onPress={() => setMode(item.id)}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                className={`mb-2 min-h-[56px] flex-row items-center rounded-[14px] border-2 px-3.5 py-2.5 ${selected ? "border-[#0F6E78] bg-[#DCEDEF]" : "border-sg-border"}`}
              >
                <Ionicons name={selected ? "radio-button-on" : "radio-button-off"} size={22} color="#0F6E78" />
                <View className="ml-3 flex-1">
                  <Text className="text-[15px] font-sg-bold text-sg-text">{item.label}</Text>
                  <Text className="text-[13px] font-sg-medium text-sg-muted">{item.info}</Text>
                </View>
              </Pressable>
            );
          })}
          <Text className="mb-2 mt-2 text-[15px] font-sg-bold text-sg-text">{t("set")}</Text>
          <View className="flex-row">
            {SETS.map((set) => (
              <Chip key={set} label={set} selected={choice.set === set} onPress={() => setChoice((value) => ({ ...value, set }))} />
            ))}
          </View>
        </View>

        <Pressable
          onPress={() => setAgreed((value) => !value)}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: agreed }}
          className="mb-3 min-h-[52px] flex-row items-center rounded-[16px] bg-sg-surface px-4 py-3"
        >
          <Ionicons name={agreed ? "checkbox" : "square-outline"} size={24} color="#0F6E78" />
          <Text className="ml-3 flex-1 text-[15px] leading-[22px] font-sg-semibold text-sg-text">{t("agree")}</Text>
        </Pressable>
        <Pressable
          disabled={!agreed}
          onPress={() => startPart(0)}
          accessibilityRole="button"
          accessibilityState={{ disabled: !agreed }}
          className={`mb-2 min-h-[56px] items-center justify-center rounded-[16px] px-4 ${agreed ? "bg-[#F2B632]" : "bg-[#E4DED2]"}`}
        >
          <Text className={`text-[17px] font-sg-bold ${agreed ? "text-[#14342A]" : "text-sg-muted"}`}>{t("start", { part: exam.parts[0].name })}</Text>
        </Pressable>
      </CareerPage>
    );
  }

  if (phase === "break") {
    const next = exam.parts[partAt + 1];
    return (
      <CareerPage>
        <ScreenHeader tone="teal" icon="cafe" eyebrow={`NMMS · ${t("set")} ${choice.set}`} title={t("partDone", { part: part.name })} />
        <View className="mb-4 rounded-[22px] bg-sg-board p-5">
          <Text className="text-[15px] leading-[23px] font-sg-medium text-[#F4EFE2]">{t("breakBody")}</Text>
          <View className="mt-4 flex-row items-center justify-between rounded-[14px] bg-[#1C4336] px-4 py-3">
            <Text className="flex-1 pr-2 text-[16px] font-sg-bold text-[#F4EFE2]">{next.name}</Text>
            <Text className="text-[15px] font-sg-bold text-[#F2B632]">
              {next.count} · {formatClock(next.minutes * 60000)}
            </Text>
          </View>
        </View>
        <Pressable onPress={() => startPart(partAt + 1)} accessibilityRole="button" className="min-h-[56px] items-center justify-center rounded-[16px] bg-[#F2B632] px-4">
          <Text className="text-[17px] font-sg-bold text-[#14342A]">{t("start", { part: next.name })}</Text>
        </Pressable>
      </CareerPage>
    );
  }

  if (phase === "done") {
    const sectionScores = exam.sections.map((section) => {
      const list = exam.questions.slice(section.first, section.first + section.count);
      return { ...section, correct: list.filter((q) => answers[q.id] === q.answer).length };
    });
    const sectionName = (id) => sectionById[id]?.name || id;
    const shown = answerView === "mistakes" ? exam.questions.filter((q) => answers[q.id] !== q.answer) : answerView === "all" ? exam.questions : [];
    const numbered = (q, option) => (option == null ? "—" : `(${q.options.indexOf(option) + 1}) ${option}`);
    return (
      <CareerPage>
        <ScreenHeader tone="teal" icon="trophy" eyebrow={`NMMS · ${test.title} · ${t("set")} ${choice.set}`} title={t("resultTitle")} />
        <View className="mb-4 rounded-[22px] bg-sg-board p-5">
          <Text className="text-[15px] font-sg-semibold text-[#B5C6BB]">{t("score")}</Text>
          <Text className="text-[44px] leading-[54px] font-sg-display text-[#F2B632]">
            {result.score} <Text className="text-[22px] text-[#F4EFE2]">/ {result.max}</Text>
          </Text>
          {result.parts.map((item) => (
            <View key={item.id} className="mt-2 flex-row items-center justify-between rounded-[12px] bg-[#1C4336] px-3 py-2.5">
              <View className="flex-1 pr-2">
                <Text className="text-[15px] font-sg-bold text-[#F4EFE2]">{item.name}</Text>
                <Text className="text-[13px] font-sg-semibold" style={{ color: item.qualified ? "#7FD6A8" : "#FF8A73" }}>
                  {t(item.qualified ? "qualified" : "notQualified")}
                </Text>
              </View>
              <Text className="text-[18px] font-sg-bold text-[#F4EFE2]">
                {item.score} / {item.max}
              </Text>
            </View>
          ))}
          <View className="mt-3 flex-row justify-between">
            {[
              ["Correct", result.correct],
              ["Wrong", result.wrong],
              ["Skipped", result.skipped],
            ].map(([label, value]) => (
              <View key={label}>
                <Text className="text-[13px] font-sg-medium text-[#B5C6BB]">{t(label)}</Text>
                <Text className="text-[18px] font-sg-bold text-[#F4EFE2]">{value}</Text>
              </View>
            ))}
          </View>
          <Text className="mt-3 text-[13px] leading-[19px] font-sg-medium text-[#B5C6BB]">{t("qualifyNote", { percent: QUALIFY_PERCENT })}</Text>
        </View>

        {result.weakChapters.length ? (
          <>
            <Text className="mb-2.5 text-[20px] leading-[28px] font-sg-display text-sg-text">{t("revise")}</Text>
            {result.weakChapters.map((chapter) => (
              <View key={`${chapter.subject}-${chapter.chapter}`} className="mb-2 rounded-[18px] bg-sg-surface px-4 py-3">
                <Text className="text-[16px] font-sg-display text-sg-text">{chapter.chapter}</Text>
                <Text className="text-[13px] font-sg-medium text-sg-muted">
                  {t("{correct} of {total} correct", chapter)}
                  {sectionName(chapter.subject) !== chapter.chapter ? ` · ${sectionName(chapter.subject)}` : ""}
                </Text>
              </View>
            ))}
            <View className="h-3" />
          </>
        ) : null}

        <Text className="mb-2.5 text-[20px] leading-[28px] font-sg-display text-sg-text">{t("bySection")}</Text>
        <View className="mb-5 overflow-hidden rounded-[18px] bg-sg-surface">
          {sectionScores.map((section, at) => (
            <View key={section.id} className={`flex-row items-center px-4 py-3 ${at ? "border-t border-sg-border" : ""}`}>
              <View className="flex-1 pr-2">
                <Text className="text-[15px] font-sg-bold text-sg-text">{section.name}</Text>
                <Text className="text-[13px] font-sg-medium text-sg-muted">
                  Q. {section.from}–{section.from + section.count - 1}
                </Text>
              </View>
              <Text className="text-[15px] font-sg-bold text-sg-text">
                {section.correct} / {section.count}
              </Text>
            </View>
          ))}
        </View>

        <Text className="mb-2.5 text-[20px] leading-[28px] font-sg-display text-sg-text">{t("topics")}</Text>
        <TopicReport chapters={result.chapters} t={t} subjectName={sectionName} />

        <Text className="mb-2.5 text-[20px] leading-[28px] font-sg-display text-sg-text">{t("answersTitle")}</Text>
        <View className="mb-3 flex-row">
          {[
            ["mistakes", "mistakesOnly"],
            ["all", "allAnswers"],
          ].map(([view, label]) => (
            <Chip key={view} label={t(label)} selected={answerView === view} onPress={() => setAnswerView((value) => (value === view ? null : view))} />
          ))}
        </View>
        {answerView === "mistakes" && !shown.length ? <Text className="mb-3 text-[15px] font-sg-semibold text-[#1C7C55]">{t("noMistakes")}</Text> : null}
        {shown.map((q) => {
          const given = answers[q.id];
          const color = given == null ? "#5F6A63" : given === q.answer ? "#1C7C55" : "#BF3F2B";
          return (
            <View key={q.id} className="mb-2.5 rounded-[18px] bg-sg-surface p-4">
              <Text className="text-[13px] font-sg-bold text-sg-muted">
                {q.number}. {sectionName(q.section)}
              </Text>
              {q.question ? <Text className="mt-1 text-[16px] leading-[24px] font-sg-semibold text-sg-text">{q.question}</Text> : null}
              {q.image ? <Image source={{ uri: q.image }} style={{ width: "100%", aspectRatio: q.imageRatio, marginTop: 8 }} resizeMode="contain" /> : null}
              <Text className="mt-2 text-[14px] font-sg-bold" style={{ color }}>
                {t("yourAnswer")}: {numbered(q, given)}
              </Text>
              <Text className="text-[14px] font-sg-bold text-[#1C7C55]">
                {t("correctAnswer")}: {numbered(q, q.answer)}
              </Text>
              {q.explanation ? (
                <Text className="mt-1.5 text-[14px] leading-[21px] font-sg-medium text-sg-text">
                  <Text className="font-sg-bold">{t("explanation")}: </Text>
                  {q.explanation}
                </Text>
              ) : null}
            </View>
          );
        })}
        <Pressable onPress={() => navigation.goBack()} accessibilityRole="button" className="mt-2 min-h-[56px] items-center justify-center rounded-[16px] bg-[#F2B632] px-4">
          <Text className="text-[17px] font-sg-bold text-[#14342A]">{t("done")}</Text>
        </Pressable>
      </CareerPage>
    );
  }

  // Running one part. No full-screen ads; the test is free, so a banner sits under the controls.
  const q = exam.questions[current];
  const section = sectionById[q.section];
  const sectionAt = part.sections.findIndex((item) => item.id === section.id);
  const partEnd = part.first + part.count - 1;
  const lowTime = remaining < 5 * 60000;
  // Last 5 minutes: red, and blinking once a second.
  const blinkOff = lowTime && Math.floor(remaining / 1000) % 2 === 0;
  const answeredInPart = exam.questions.slice(part.first, partEnd + 1).filter((item) => answers[item.id] != null).length;
  const answeredInSection = exam.questions.slice(section.first, section.first + section.count).filter((item) => answers[item.id] != null).length;
  const jumpSection = (step) => goTo(part.sections[sectionAt + step].first);

  return (
    <View className="flex-1 bg-sg-bg" style={{ paddingTop: insets.top, paddingBottom: Math.max(insets.bottom, 8) }}>
      <View className="flex-row items-center bg-sg-board px-4 py-3">
        <View className="flex-1">
          <Text className="text-[13px] font-sg-semibold text-[#B5C6BB]" numberOfLines={1}>
            {part.name}
          </Text>
          <Text
            className="text-[26px] leading-[32px] font-sg-display"
            style={{ color: lowTime ? "#FF8A73" : "#F2B632", opacity: blinkOff ? 0.35 : 1 }}
            accessibilityLabel={`${t("timeLeft")} ${formatClock(remaining)}`}
          >
            {formatClock(remaining)}
          </Text>
        </View>
        <Pressable
          onPress={() => setShowPalette(true)}
          accessibilityRole="button"
          accessibilityLabel={t("allQuestions")}
          className="mr-2 min-h-[44px] flex-row items-center rounded-[12px] bg-[#1C4336] px-3"
        >
          <Ionicons name="grid" size={16} color="#F4EFE2" />
          <Text className="ml-1.5 text-[14px] font-sg-bold text-[#F4EFE2]">
            {answeredInPart}/{part.count}
          </Text>
        </Pressable>
        <Pressable onPress={confirmSubmit} accessibilityRole="button" className="min-h-[44px] justify-center rounded-[12px] bg-[#F2B632] px-3">
          <Text className="text-[14px] font-sg-bold text-[#14342A]">{t("submitPart")}</Text>
        </Pressable>
      </View>

      {/* Section bar: works for 9 MAT blocks or 8 SAT subjects without a scrolling strip. */}
      <View className="flex-row items-center border-b border-sg-border bg-sg-surface px-2 py-1.5">
        <Pressable disabled={sectionAt === 0} onPress={() => jumpSection(-1)} accessibilityRole="button" className="h-11 w-11 items-center justify-center">
          <Ionicons name="chevron-back" size={22} color={sectionAt === 0 ? "#C9C2B4" : "#0F6E78"} />
        </Pressable>
        <Pressable onPress={() => setShowPalette(true)} accessibilityRole="button" className="min-h-[44px] flex-1 justify-center px-1">
          <Text className="text-center text-[15px] font-sg-bold text-sg-text" numberOfLines={1}>
            {section.name}
          </Text>
          <Text className="text-center text-[12px] font-sg-medium text-sg-muted">
            {t("sectionInfo", { from: section.from, to: section.from + section.count - 1, answered: answeredInSection, count: section.count })}
          </Text>
        </Pressable>
        <Pressable
          disabled={sectionAt === part.sections.length - 1}
          onPress={() => jumpSection(1)}
          accessibilityRole="button"
          className="h-11 w-11 items-center justify-center"
        >
          <Ionicons name="chevron-forward" size={22} color={sectionAt === part.sections.length - 1 ? "#C9C2B4" : "#0F6E78"} />
        </Pressable>
      </View>

      <ScrollView className="flex-1" contentContainerStyle={{ padding: 16 }}>
        {section.directions ? (
          <Pressable onPress={() => setShowDirections((value) => !value)} accessibilityRole="button" className="mb-3 rounded-[14px] bg-[#FBF3DC] px-3.5 py-2.5">
            <View className="flex-row items-center">
              <Text className="flex-1 text-[13px] font-sg-bold text-[#7A5A12]">
                {t("directions")} (Q. {section.from}–{section.from + section.count - 1})
              </Text>
              <Ionicons name={showDirections ? "chevron-up" : "chevron-down"} size={16} color="#7A5A12" />
            </View>
            {showDirections ? <Text className="mt-1 text-[14px] leading-[21px] font-sg-medium text-[#4A3A12]">{section.directions}</Text> : null}
          </Pressable>
        ) : null}

        <Text className="mb-2 text-[18px] leading-[27px] font-sg-semibold text-sg-text">
          <Text className="font-sg-bold">{q.number}. </Text>
          {q.question}
        </Text>
        {q.image ? <Figure uri={q.image} ratio={q.imageRatio} hint={t("tapFigure")} onOpen={() => setZoom(q)} /> : null}

        {q.options.map((option, at) => {
          const chosen = answers[q.id] === option;
          return (
            <Pressable
              key={`${at}-${option}`}
              onPress={() => setAnswers((value) => ({ ...value, [q.id]: option }))}
              accessibilityRole="radio"
              accessibilityState={{ checked: chosen }}
              className={`mb-2.5 min-h-[54px] flex-row items-center rounded-[16px] border-2 px-4 py-3 ${chosen ? "border-[#0F6E78] bg-[#DCEDEF]" : "border-transparent bg-sg-surface"}`}
            >
              <View className={`mr-3 h-8 w-8 items-center justify-center rounded-full border-2 ${chosen ? "border-[#0F6E78] bg-[#0F6E78]" : "border-sg-border"}`}>
                <Text className={`text-[14px] font-sg-bold ${chosen ? "text-[#F4EFE2]" : "text-sg-muted"}`}>{at + 1}</Text>
              </View>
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
            className="mr-2 min-h-[46px] flex-1 items-center justify-center rounded-[14px] bg-sg-surface px-2"
          >
            <Text className="text-[14px] font-sg-bold text-[#6B4FA0]" numberOfLines={1}>
              {t(marked[q.id] ? "marked" : "mark")}
            </Text>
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
            className="min-h-[46px] flex-1 items-center justify-center rounded-[14px] bg-sg-surface px-2"
          >
            <Text className={`text-[14px] font-sg-bold ${answers[q.id] == null ? "text-sg-muted" : "text-sg-text"}`} numberOfLines={1}>
              {t("clear")}
            </Text>
          </Pressable>
        </View>
        <View className="flex-row">
          <Pressable
            disabled={current === part.first}
            onPress={() => goTo(current - 1)}
            accessibilityRole="button"
            className="mr-2 min-h-[52px] flex-1 items-center justify-center rounded-[14px] border border-sg-border"
          >
            <Text className={`text-[15px] font-sg-bold ${current === part.first ? "text-sg-muted" : "text-sg-text"}`}>◀ {t("previous")}</Text>
          </Pressable>
          <Pressable
            onPress={() => (current === partEnd ? confirmSubmit() : goTo(current + 1))}
            accessibilityRole="button"
            className="min-h-[52px] flex-[2] items-center justify-center rounded-[14px] bg-[#0F6E78]"
          >
            <Text className="text-[15px] font-sg-bold text-[#F4EFE2]">{current === partEnd ? t("submitPart") : `${t("next")} ▶`}</Text>
          </Pressable>
        </View>
        <View className="mt-2 items-center">
          <BannerAdComponent />
        </View>
      </View>

      <Modal visible={showPalette} transparent animationType="slide" onRequestClose={() => setShowPalette(false)}>
        <Pressable className="flex-1 bg-black/40" onPress={() => setShowPalette(false)} accessibilityLabel={t("close")} />
        <View className="max-h-[80%] rounded-t-[24px] bg-sg-bg px-4 pt-4" style={{ paddingBottom: Math.max(insets.bottom, 16) }}>
          <Text className="mb-2 text-[20px] font-sg-display text-sg-text">{part.name}</Text>
          <View className="mb-3 flex-row flex-wrap">
            {[
              [COLORS.answered, t("legendAnswered")],
              [COLORS.review, t("legendReview")],
              [COLORS.seen, t("legendSeen")],
              [COLORS.notSeen, t("legendNotSeen")],
            ].map(([color, label]) => (
              <View key={label} className="mb-1 mr-3 flex-row items-center">
                <View className="mr-1.5 h-3 w-3 rounded-full" style={{ backgroundColor: color }} />
                <Text className="text-[13px] font-sg-medium text-sg-text">{label}</Text>
              </View>
            ))}
          </View>
          <ScrollView>
            {part.sections.map((item) => (
              <View key={item.id} className="mb-3">
                <Text className="mb-1.5 text-[14px] font-sg-bold text-sg-muted">
                  {item.name} · Q. {item.from}–{item.from + item.count - 1}
                </Text>
                <View className="flex-row flex-wrap">
                  {exam.questions.slice(item.first, item.first + item.count).map((entry, offset) => {
                    const at = item.first + offset;
                    const style = paletteStyle(entry, answers, marked, visited);
                    return (
                      <Pressable
                        key={entry.id}
                        onPress={() => goTo(at)}
                        accessibilityRole="button"
                        accessibilityLabel={String(entry.number)}
                        className={`mb-2 mr-2 h-11 w-11 items-center justify-center rounded-[12px] ${at === current ? "border-2 border-[#14342A]" : ""}`}
                        style={{ backgroundColor: style.bg }}
                      >
                        <Text className="text-[13px] font-sg-bold" style={{ color: style.text }}>
                          {entry.number}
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

      <Modal visible={Boolean(zoom)} transparent animationType="fade" onRequestClose={() => setZoom(null)}>
        <Pressable className="flex-1 justify-center bg-black/90 px-2" onPress={() => setZoom(null)} accessibilityLabel={t("close")}>
          {zoom ? <Image source={{ uri: zoom.image }} style={{ width: "100%", aspectRatio: zoom.imageRatio, backgroundColor: "#FFFFFF" }} resizeMode="contain" /> : null}
        </Pressable>
      </Modal>
    </View>
  );
}
