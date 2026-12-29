import React from "react";
import { Pressable, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { applicationsClosed } from "./jobDates";
import { JOB_CATEGORIES } from "./jobsCatalog";
import { JOB_STATS } from "./jobStats";
import { STATUS_UI } from "./StatusPill";
import useJobStore from "./useJobStore";

// Name on the left, number of posts on the right, so a list can be compared at a glance.
// flat: inside a Sheet, which already gives the background and the lines.
export default function JobRow({ job, result, onPress, t, flat = false }) {
  const category = JOB_CATEGORIES.find((item) => item.id === job.category);
  const status = STATUS_UI[result.status];
  const posts = JOB_STATS[job.id]?.posts;
  const closed = applicationsClosed(job.id);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      className={`min-h-[72px] flex-row items-center px-4 py-3 active:bg-sg-bg2 ${flat ? "" : "mb-2 rounded-[18px] bg-sg-surface"}`}
    >
      <View className="h-10 w-10 items-center justify-center rounded-[12px]" style={{ backgroundColor: category.color }}>
        <Ionicons name={category.icon} size={19} color="#F4EFE2" />
      </View>
      <View className="ml-4 flex-1 pr-3">
        <Text className="text-[16px] leading-[23px] font-sg-bold text-sg-text">{t(job.name)}</Text>
        <Text numberOfLines={1} className="text-[13px] leading-[19px] font-sg-medium text-sg-muted">{t(job.full)}</Text>
        <Text className="mt-0.5 text-[13px] leading-[19px] font-sg-bold" style={{ color: closed ? "#5F6A63" : status.color }}>
          {t(closed ? "Applications closed" : status.label)}
        </Text>
      </View>
      {posts ? (
        <View className="items-end">
          <Text className="text-[16px] leading-[22px] font-sg-display text-sg-text" style={{ fontVariant: ["tabular-nums"] }}>{posts}</Text>
          <Text className="text-[12px] leading-[17px] font-sg-medium text-sg-muted">{t("posts")}</Text>
        </View>
      ) : (
        <Ionicons name="chevron-forward" size={18} color="#5F6A63" />
      )}
    </Pressable>
  );
}

// Sits in the teal header, so it matches the back button beside it.
export function SaveJobButton({ jobId, t }) {
  const { saved, toggleSave } = useJobStore();
  const isSaved = saved.includes(jobId);
  return (
    <Pressable
      onPress={() => toggleSave(jobId)}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={t(isSaved ? "Remove from saved" : "Save job")}
      accessibilityState={{ selected: isSaved }}
      className="h-11 w-11 items-center justify-center rounded-[14px] bg-[#14342A]/20 active:opacity-60"
    >
      <Ionicons name={isSaved ? "bookmark" : "bookmark-outline"} size={20} color={isSaved ? "#F2B632" : "#F4EFE2"} />
    </Pressable>
  );
}
