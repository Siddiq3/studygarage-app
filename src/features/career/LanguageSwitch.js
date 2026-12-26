import React from "react";
import { Pressable, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";

const OPTIONS = [
  { key: "en", label: "English" },
  { key: "te", label: "తెలుగు" },
];

// Both languages always visible, the current one filled: a single "English" pill was not read as a
// language switch.
export function LanguageSwitch({ lang, onChange, dark = false }) {
  return (
    <View
      className={`flex-row items-center rounded-full p-0.5 ${dark ? "bg-[#F4EFE2]/14" : "border border-sg-border bg-white"}`}
      accessibilityRole="radiogroup"
      accessibilityLabel="Language / భాష"
    >
      <Ionicons name="language" size={16} color={dark ? "#F4EFE2" : "#5F6A63"} style={{ marginHorizontal: 6 }} />
      {OPTIONS.map((o) => {
        const on = lang === o.key;
        return (
          <Pressable
            key={o.key}
            onPress={() => onChange(o.key)}
            accessibilityRole="radio"
            accessibilityState={{ selected: on }}
            className={`min-h-[36px] justify-center rounded-full px-3 ${on ? (dark ? "bg-[#F2B632]" : "bg-[#17694F]") : ""}`}
          >
            <Text className={`text-[13px] font-sg-bold ${on ? (dark ? "text-[#14342A]" : "text-white") : dark ? "text-[#F4EFE2]" : "text-sg-muted"}`}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

