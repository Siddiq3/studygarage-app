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
    <View className="mb-5 rounded-[22px] bg-sg-board p-4">
      <Text className="text-[22px] leading-[28px] font-sg-display text-[#F4EFE2]">{t("hubTitle")}</Text>
      <Text className="mb-4 mt-0.5 text-[14px] leading-[20px] font-sg-medium text-[#B5C6BB]">{t("hubSub")}</Text>
      <GoalChooser goal={goal} onChange={setGoal} t={t} dark />

      <View className="mt-4 flex-row flex-wrap justify-between">
        {SUBJECTS.map((s) => (
          <Pressable
            key={s.key}
            onPress={() => navigation.navigate("Ssc27Subject", { subject: s.key })}
            accessibilityRole="button"
            className="mb-2.5 min-h-[64px] w-[48.5%] flex-row items-center rounded-[14px] bg-[#F4EFE2] px-3 active:opacity-80"
          >
            <View className="mr-2.5 h-9 w-9 items-center justify-center rounded-[10px] bg-[#DDEBE2]">
              <Ionicons name={s.icon} size={19} color="#17694F" />
            </View>
            <Text className="flex-1 text-[15px] leading-[20px] font-sg-bold text-[#14342A]" numberOfLines={2}>
              {name(s)}
            </Text>
          </Pressable>
        ))}
        <Pressable
          onPress={() => navigation.navigate("apblueprint1")}
          accessibilityRole="button"
          className="mb-2.5 min-h-[64px] w-[48.5%] flex-row items-center rounded-[14px] border border-[#F2B632] px-3 active:opacity-80"
        >
          <Ionicons name="grid" size={20} color="#F2B632" />
          <Text className="ml-2.5 flex-1 text-[14px] leading-[19px] font-sg-bold text-[#F4EFE2]" numberOfLines={2}>
            {t("blueprint")}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
