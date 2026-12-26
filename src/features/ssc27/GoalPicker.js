import React, { useState } from "react";
import { Pressable, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import * as Haptics from "expo-haptics";
import { GOALS } from "./ssc27Data";

// Three goal chips: Pass / Good marks / A1-A2. `dark` for the green board card.
export default function GoalPicker({ goal, onChange, t, dark = false }) {
  return (
    <View className="flex-row gap-2" accessibilityRole="radiogroup">
      {GOALS.map((g) => {
        const on = goal === g;
        return (
          <Pressable
            key={g}
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              onChange(g);
            }}
            accessibilityRole="radio"
            accessibilityState={{ selected: on }}
            className={`min-h-[60px] flex-1 justify-center rounded-[14px] border px-2 py-2 ${
              on ? "border-[#F2B632] bg-[#F2B632]" : dark ? "border-[#3C5A4E] bg-[#1C4336]" : "border-sg-border bg-white"
            }`}
          >
            <Text className={`text-center text-[15px] font-sg-bold ${on ? "text-[#14342A]" : dark ? "text-[#F4EFE2]" : "text-sg-text"}`}>
              {t(g)}
            </Text>
            <Text className={`text-center text-[12px] font-sg-medium ${on ? "text-[#3A3A22]" : dark ? "text-[#B5C6BB]" : "text-sg-muted"}`}>
              {t(`${g}Hint`)}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

// Asks the goal once; after that it is one line ("Your goal: Good marks · Change") so every visit starts
// with what to open, not with the question again.
export function GoalChooser({ goal, onChange, t, dark = false }) {
  const [open, setOpen] = useState(false);
  if (!goal || open) {
    return (
      <View>
        <Text className={`mb-2 text-[16px] font-sg-bold ${dark ? "text-[#F4EFE2]" : "text-sg-text"}`}>{t("goalAsk")}</Text>
        <GoalPicker
          goal={goal}
          t={t}
          dark={dark}
          onChange={(g) => {
            onChange(g);
            setOpen(false);
          }}
        />
        {!goal ? <Text className={`mt-2 text-[13px] leading-[18px] font-sg-medium ${dark ? "text-[#B5C6BB]" : "text-sg-muted"}`}>{t("goalHint")}</Text> : null}
      </View>
    );
  }
  return (
    <Pressable
      onPress={() => setOpen(true)}
      accessibilityRole="button"
      accessibilityLabel={`${t("yourGoal")}: ${t(goal)}. ${t("change")}`}
      className={`min-h-[48px] flex-row items-center rounded-[14px] px-3 ${dark ? "bg-[#1C4336]" : "border border-sg-border bg-white"}`}
    >
      <Ionicons name="flag" size={18} color="#F2B632" />
      <Text className={`ml-2 flex-1 text-[15px] font-sg-semibold ${dark ? "text-[#F4EFE2]" : "text-sg-text"}`} numberOfLines={1}>
        {t("yourGoal")}: <Text className="font-sg-bold">{t(goal)}</Text>
        <Text className={dark ? "text-[#B5C6BB]" : "text-sg-muted"}> · {t(`${goal}Hint`)}</Text>
      </Text>
      <Text className={`text-[14px] font-sg-bold ${dark ? "text-[#F2B632]" : "text-[#17694F]"}`}>{t("change")}</Text>
    </Pressable>
  );
}
