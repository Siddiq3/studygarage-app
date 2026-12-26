import React from "react";
import { Pressable, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import useCareerLanguage from "../career/careerI18n";
import { SUBJECTS, textFor } from "./ssc27Data";
import { GoalChooser } from "./GoalPicker";
import useSsc27Prefs from "./useSsc27Prefs";

// On the AP 10th home, under the 100 Days Plan card: the goal, then every subject one tap away.
export default function Ssc27Home({ navigation }) {
  const { lang } = useCareerLanguage("Andhra Pradesh");
  const t = textFor(lang);
  const name = (s) => (lang === "te" ? s.te : s.en);
  const { goal, setGoal } = useSsc27Prefs();

  return (
    <View className="mb-6">
      <Text className="text-[22px] leading-[28px] font-sg-display text-sg-text">{t("hubTitle")}</Text>
      <Text className="mb-3 mt-0.5 text-[14px] leading-[20px] font-sg-medium text-sg-muted">{t("hubSub")}</Text>
      <GoalChooser goal={goal} onChange={setGoal} t={t} />

      <View className="mt-3 flex-row flex-wrap justify-between">
        {SUBJECTS.map((s, i) => (
          <Pressable
            key={s.key}
            onPress={() => navigation.navigate("Ssc27Subject", { subject: s.key })}
            accessibilityRole="button"
            className={`mb-2.5 min-h-[60px] ${i === SUBJECTS.length - 1 && SUBJECTS.length % 2 ? "w-full" : "w-[48.5%]"} flex-row items-center rounded-[14px] border border-sg-border bg-sg-surface px-3 active:opacity-80`}
          >
            <View className="mr-2.5 h-9 w-9 items-center justify-center rounded-[10px] bg-[#DDEBE2]">
              <Ionicons name={s.icon} size={19} color="#17694F" />
            </View>
            <Text className="flex-1 text-[15px] leading-[20px] font-sg-bold text-sg-text" numberOfLines={2}>
              {name(s)}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
