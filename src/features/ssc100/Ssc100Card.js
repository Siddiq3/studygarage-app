import React, { useCallback, useState } from "react";
import { Image, Pressable, Text, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect } from "@react-navigation/native";
import useCareerLanguage from "../career/careerI18n";
import { daysBetween, dayStatus, streakOn, translator } from "./ssc100Plan";
import { storeFor } from "./ssc100Store";
import { toLocalDateKey } from "../../utils/dateKey";

const boy = require("../../../assets/boy.png");
const girl = require("../../../assets/girl.png");
const avatarSource = (avatar) => (/^(https?:|file:|content:|data:image)/.test(avatar || "") ? { uri: avatar } : avatar === "girl" ? girl : boy);

// Entry card on the AP 10th home (kind "ssc100") and the AP Inter home (kind "inter27"): "Day 9 · 96 days to
// exam", the streak, and the way into today's plan.
export default function Ssc100Card({ navigation, kind = "ssc100" }) {
  const { lang } = useCareerLanguage("Andhra Pradesh");
  const [state, setState] = useState(null);
  const t = translator(lang === "te" ? "te" : "en", state?.plan?.text);
  const [avatar, setAvatar] = useState(null);

  // Re-read on focus so the streak is fresh after finishing a day.
  useFocusEffect(
    useCallback(() => {
      let active = true;
      const { loadPlan, loadLevel, loadProgress } = storeFor(kind);
      Promise.all([loadPlan(), loadLevel(), loadProgress(), AsyncStorage.getItem("avatar")])
        .then(([plan, level, progress, storedAvatar]) => {
          if (!active) return;
          const today = toLocalDateKey();
          setAvatar(storedAvatar);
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
      className="mb-4 rounded-[22px] bg-sg-board p-5 active:opacity-90"
    >
      <View className="flex-row items-center">
        <View className="flex-1 pr-3">
          <Text className="text-[13px] font-sg-bold tracking-[1px] text-[#F2B632]">{t("cardEyebrow")}</Text>
          <Text className="mt-1 text-[22px] leading-[28px] font-sg-display text-[#F4EFE2]">{t("cardTitle")}</Text>
          {line ? <Text className="mt-1 text-[15px] leading-[21px] font-sg-semibold text-[#B5C6BB]">{line}</Text> : null}
        </View>
        <Image source={avatarSource(avatar)} className="h-14 w-14 rounded-full" resizeMode="cover" />
      </View>
      <View className="mt-4 h-2 overflow-hidden rounded-full bg-[#1C4336]">
        <View className="h-2 rounded-full bg-[#F2B632]" style={{ width: `${Math.round(passed * 100)}%` }} />
      </View>
      <View className="mt-4 flex-row items-center justify-between">
        <Text className="text-[14px] font-sg-bold text-[#F4EFE2]">{state?.streak ? t("streak", { days: state.streak }) : ""}</Text>
        <View className="min-h-[44px] justify-center rounded-[12px] bg-[#F2B632] px-4">
          <Text className="text-[15px] font-sg-bold text-[#14342A]">{t("open")}</Text>
        </View>
      </View>
    </Pressable>
  );
}
