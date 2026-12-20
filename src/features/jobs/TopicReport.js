import React from "react";
import { Text, View } from "react-native";

// Every topic, weakest first: green 80%+, orange 60–79%, red below 60%.
export default function TopicReport({ chapters, t, subjectName }) {
  return (
    <View className="mb-5 overflow-hidden rounded-[18px] bg-sg-surface">
      {chapters.map((chapter, at) => {
        const percent = Math.round((chapter.correct / chapter.total) * 100);
        const [color, label] = percent >= 80 ? ["#1C7C55", "Strong"] : percent >= 60 ? ["#B7791F", "Okay"] : ["#BF3F2B", "Weak"];
        // MAT blocks are their own topic: skip the repeat ("Number series · Number series").
        const subject = subjectName(chapter.subject);
        return (
          <View key={`${chapter.subject}-${chapter.chapter}`} className={`px-4 py-3 ${at ? "border-t border-sg-border" : ""}`}>
            <View className="flex-row items-center justify-between">
              <Text className="flex-1 pr-2 text-[15px] font-sg-bold text-sg-text">{chapter.chapter}</Text>
              <Text className="text-[14px] font-sg-bold" style={{ color }}>
                {t(label)} · {percent}%
              </Text>
            </View>
            <Text className="text-[13px] font-sg-medium text-sg-muted">
              {t("{correct} of {total} correct", chapter)}
              {subject && subject !== chapter.chapter ? ` · ${subject}` : ""}
            </Text>
            <View className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-sg-bg2">
              <View className="h-full rounded-full" style={{ width: `${percent}%`, backgroundColor: color }} />
            </View>
          </View>
        );
      })}
    </View>
  );
}
