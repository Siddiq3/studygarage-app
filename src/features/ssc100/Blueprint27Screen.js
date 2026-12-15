import React, { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import ScreenHeader from "../../design-system/components/ScreenHeader";
import { CareerPage } from "../career/careerUi";
import useInterstitialAd from "../../../InterstitialAdComponent";
import { loadFile } from "./ssc100Store";

// SSC 2027 blueprint, step 1: every subject in a list. Tapping one opens Blueprint27SubjectScreen.
// Data: QuizData quizdata/ssc100/blueprint27.json, so subjects and marks change without an app update.
export default function Blueprint27Screen({ navigation }) {
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const [questions, setQuestions] = useState({});
  const opening = useRef(false);
  const { showAdAndWaitForClose } = useInterstitialAd();

  const load = () => {
    setFailed(false);
    loadFile("blueprint27.json").then(setData).catch(() => setFailed(true));
  };
  useEffect(load, []);
  useEffect(() => {
    loadFile("mp27-questions.json").then((d) => setQuestions(d.subjects || {})).catch(() => {});
  }, []);

  // AdMob: the interstitial comes at this natural break (list -> subject), only when the app-wide
  // limits in InterstitialAdComponent allow it (not in the first minute, at most one every 3 minutes).
  // The subject opens after the ad closes, or at once when no ad is due.
  const open = async (id) => {
    if (opening.current) return;
    opening.current = true;
    try {
      await showAdAndWaitForClose();
    } finally {
      opening.current = false;
      navigation.navigate("Blueprint27Subject", { id });
    }
  };

  if (!data) {
    return (
      <CareerPage>
        <ScreenHeader tone="board" icon="grid" title="SSC 2027 Blueprint" />
        {failed ? (
          <Pressable onPress={load} accessibilityRole="button" className="items-center py-10">
            <Text className="text-[15px] font-sg-medium text-sg-muted">Could not load. Check your internet.</Text>
            <Text className="mt-2 text-[15px] font-sg-bold text-[#0F6E78]">Try again</Text>
          </Pressable>
        ) : (
          <View className="items-center py-10">
            <ActivityIndicator color="#17694F" />
          </View>
        )}
      </CareerPage>
    );
  }

  return (
    <CareerPage>
      <ScreenHeader tone="board" icon="grid" eyebrow="BSE AP · 2026-27" title="SSC 2027 Blueprint" subtitle="Pick a subject to see chapter-wise marks" />

      {data.subjects.map((s) => {
        const best = s.groups
          .flatMap((g) => g.chapters)
          .filter((c) => c.marks > 0)
          .sort((a, b) => b.marks - a.marks)[0];
        const practice = (questions[s.id] || []).length;
        return (
          <Pressable
            key={s.id}
            onPress={() => open(s.id)}
            accessibilityRole="button"
            className="mb-3 min-h-[72px] flex-row items-center rounded-[16px] border border-sg-border bg-white p-3.5"
          >
            <View className="flex-1 pr-3">
              <Text className="text-[17px] font-sg-bold text-sg-text">{s.name}</Text>
              <Text className="mt-0.5 text-[13px] font-sg-medium text-sg-muted">
                {s.marks} marks · {s.time} · {s.questions} questions
              </Text>
              {best ? (
                <Text className="mt-1 text-[13px] font-sg-semibold text-[#17694F]">
                  Most marks: {best.name} ({best.marks})
                </Text>
              ) : null}
              {practice ? (
                <Text className="mt-0.5 text-[13px] font-sg-semibold text-[#0F6E78]">{practice} model paper questions to practise</Text>
              ) : null}
            </View>
            <Ionicons name="chevron-forward" size={20} color="#5F6A63" />
          </Pressable>
        );
      })}

      <Text className="mt-3 text-center text-[12px] leading-[17px] font-sg-medium text-sg-muted">
        Source: {data.source}. StudyGarage is not an official board app.
      </Text>
    </CareerPage>
  );
}
