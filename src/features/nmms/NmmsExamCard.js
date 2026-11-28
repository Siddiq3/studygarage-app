import React, { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import useCareerLanguage from "../career/careerI18n";
import { formatDay, loadNmmsIndex, testStatus } from "./nmmsPaper";

const STATE_BOARD = "Andhra Pradesh";

function TestRow({ test, onStart, t }) {
  const status = testStatus(test);
  const open = status === "open";
  return (
    <Pressable
      disabled={!open}
      onPress={onStart}
      accessibilityRole="button"
      accessibilityState={{ disabled: !open }}
      className="mt-2.5 min-h-[72px] flex-row items-center rounded-[16px] bg-[#1C4336] px-4 py-3 active:opacity-90"
    >
      <View className="flex-1 pr-3">
        <Text className="text-[17px] leading-[23px] font-sg-display text-[#F4EFE2]">{t(test.title)}</Text>
        <Text className="mt-0.5 text-[13px] leading-[19px] font-sg-medium text-[#B5C6BB]">
          {open
            ? t("Live now · {questions} questions · 2 parts of 90 minutes", { questions: test.questions ?? 180 })
            : status === "locked"
              ? t("Opens on {date}", { date: formatDay(test.opensOn) })
              : t("Date will be announced soon")}
        </Text>
      </View>
      {open ? (
        <View className="min-h-[44px] justify-center rounded-[12px] bg-[#F2B632] px-4">
          <Text className="text-[15px] font-sg-bold text-[#14342A]">{t("Start")}</Text>
        </View>
      ) : (
        <Ionicons name={status === "locked" ? "lock-closed" : "time-outline"} size={22} color="#B5C6BB" />
      )}
    </Pressable>
  );
}

// The NMMS grand test, shown on the NMMS home above study material and old papers.
export default function NmmsExamCard({ navigation }) {
  const { t } = useCareerLanguage(STATE_BOARD);
  const [tests, setTests] = useState([]);

  useEffect(() => {
    let active = true;
    loadNmmsIndex()
      .then((list) => active && setTests(list))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return (
    <View className="mb-4 rounded-[22px] bg-sg-board p-5">
      <View className="mb-1 flex-row items-center">
        <Ionicons name="timer" size={16} color="#F2B632" />
        <Text className="ml-1.5 text-[13px] font-sg-bold tracking-[1px] text-[#F2B632]">{t("REAL EXAM PRACTICE")}</Text>
      </View>
      <Text className="text-[26px] leading-[32px] font-sg-display text-[#F4EFE2]">{t("NMMS Grand Test")}</Text>
      <Text className="mt-1 text-[14px] leading-[21px] font-sg-medium text-[#B5C6BB]">
        {t("The full paper like exam day: Part I MAT and Part II SAT, 90 minutes each, sets A to D, no negative marks.")}
      </Text>
      {tests.length ? (
        tests.map((test) => (
          <TestRow
            key={test.id}
            test={test}
            t={t}
            onStart={() => navigation.navigate("NmmsExamScreen", { test })}
          />
        ))
      ) : (
        <TestRow test={{ title: "Practice tests" }} t={t} />
      )}
    </View>
  );
}
