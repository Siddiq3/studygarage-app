import React, { useCallback, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import useCareerLanguage from "../career/careerI18n";
import { daysBetween, dayStatus, streakOn, translator } from "./ssc100Plan";
import { storeFor } from "./ssc100Store";
import { toLocalDateKey } from "../../utils/dateKey";

// Entry card on the AP 10th home (kind "ssc100") and the AP Inter home (kind "inter27"): "Day 9 · 96 days to
// exam", the streak, and the way into today's plan.
export default function Ssc100Card({ navigation, kind = "ssc100" }) {
  const { lang } = useCareerLanguage("Andhra Pradesh");
  const [state, setState] = useState(null);
  const t = translator(lang === "te" ? "te" : "en", state?.plan?.text);

  // Re-read on focus so the streak is fresh after finishing a day.
  useFocusEffect(
    useCallback(() => {
      let active = true;
      const { loadPlan, loadLevel, loadProgress } = storeFor(kind);
      Promise.all([loadPlan(), loadLevel(), loadProgress()])
        .then(([plan, level, progress]) => {
          if (!active) return;
          const today = toLocalDateKey();
          setState({ plan, today, status: dayStatus(plan, today), streak: level ? streakOn(plan, progress, level, today) : 0 });
        })
        .catch(() => {});
      return () => {
        active = false;
      };
    }, [kind])
  );

  // The SSC words are built in; another plan's come with its file, so its card waits for the file.
  if (!state && kind !== "ssc100") return null;
  const status = state?.status;
  const line = !status
    ? ""
    : status.phase === "exam"
      ? t("examLine")
      : status.phase === "before"
        ? t("beforeLine", { left: status.daysToExam })
        : t("dayLine", { day: status.dayNumber, left: status.daysToExam });
  const total = state ? daysBetween(state.plan.start, state.plan.examStart) : 1;
  const passed = status?.phase === "plan" ? status.dayNumber / total : status?.phase === "exam" ? 1 : 0;

  return (
    <Pressable
      onPress={() => navigation.navigate("Ssc100DayScreen", { kind })}
      accessibilityRole="button"
      className="mb-6 rounded-[20px] border border-sg-border bg-sg-surface p-4 active:opacity-90"
    >
      <Text className="text-[20px] leading-[26px] font-sg-display text-sg-text">{t("cardTitle")}</Text>
      {line ? <Text className="mt-0.5 text-[15px] leading-[21px] font-sg-semibold text-sg-muted">{line}</Text> : null}
      <View className="mt-3 h-2 overflow-hidden rounded-full bg-[#E7E1D2]">
        <View className="h-2 rounded-full bg-[#17694F]" style={{ width: `${Math.round(passed * 100)}%` }} />
      </View>
      <View className="mt-3 flex-row items-center justify-between">
        <Text className="flex-1 pr-3 text-[14px] font-sg-bold text-[#C4551A]">{state?.streak ? t("streak", { days: state.streak }) : ""}</Text>
        <View className="min-h-[44px] justify-center rounded-[12px] bg-[#F2B632] px-4">
          <Text className="text-[15px] font-sg-bold text-[#14342A]">{t("open")}</Text>
        </View>
      </View>
    </Pressable>
  );
}
