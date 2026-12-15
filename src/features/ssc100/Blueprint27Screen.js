import React, { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import ScreenHeader from "../../design-system/components/ScreenHeader";
import { CareerPage } from "../career/careerUi";
import { loadFile } from "./ssc100Store";

// Chapter-wise marks from the BSE AP 2027 model papers. Data: QuizData quizdata/ssc100/blueprint27.json,
// so marks and papers change on GitHub without an app update.
const total = (c) => (c.marks || 0) + (c.choice || 0);
const marksText = (c) => [c.marks ? `${c.marks} marks` : null, c.choice ? `(${c.choice}) choice` : null].filter(Boolean).join(" + ");

function ChapterRow({ chapter, max, count, onPractise }) {
  if (chapter.skip) {
    return (
      <View className="min-h-[44px] flex-row items-center justify-between border-b border-sg-border py-2.5">
        <Text className="flex-1 pr-3 text-[15px] font-sg-medium text-sg-muted line-through">{chapter.name}</Text>
        <Text className="rounded-full bg-[#F3E3DF] px-2.5 py-1 text-[12px] font-sg-bold text-[#8C2F4B]">Not in exam</Text>
      </View>
    );
  }
  if (chapter.marks == null && !chapter.choice) {
    return (
      <View className="border-b border-sg-border py-2.5">
        <Text className="text-[15px] font-sg-semibold text-sg-text">{chapter.name}</Text>
        <Text className="mt-0.5 text-[14px] leading-[20px] font-sg-medium text-sg-muted">{chapter.note}</Text>
      </View>
    );
  }
  return (
    <View className="border-b border-sg-border py-2.5">
      <View className="flex-row items-start justify-between">
        <View className="flex-1 pr-3">
          <Text className="text-[15px] leading-[21px] font-sg-semibold text-sg-text">{chapter.name}</Text>
          {chapter.te ? <Text className="text-[14px] leading-[20px] font-sg-medium text-sg-muted">{chapter.te}</Text> : null}
        </View>
        <Text className="text-[14px] font-sg-bold text-[#17694F]">{marksText(chapter)}</Text>
      </View>
      <View className="mt-1.5 h-2 flex-row overflow-hidden rounded-full bg-[#E7E1D2]">
        <View className="h-2 bg-[#17694F]" style={{ width: `${((chapter.marks || 0) / max) * 100}%` }} />
        <View className="h-2 bg-[#F2B632]" style={{ width: `${((chapter.choice || 0) / max) * 100}%` }} />
      </View>
      {chapter.note ? <Text className="mt-1 text-[13px] font-sg-medium text-sg-muted">{chapter.note}</Text> : null}
      {count ? (
        <Pressable onPress={onPractise} accessibilityRole="button" className="mt-1.5 min-h-[40px] flex-row items-center self-start">
          <Ionicons name="create-outline" size={17} color="#0F6E78" />
          <Text className="ml-1.5 text-[14px] font-sg-bold text-[#0F6E78]">
            Practise {count} model paper {count === 1 ? "question" : "questions"}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export default function Blueprint27Screen({ navigation }) {
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const [picked, setPicked] = useState(0);
  const [questions, setQuestions] = useState({});

  const load = () => {
    setFailed(false);
    loadFile("blueprint27.json").then(setData).catch(() => setFailed(true));
  };
  useEffect(load, []);
  // Optional: without it the blueprint still shows, just without the practise links.
  useEffect(() => {
    loadFile("mp27-questions.json").then((d) => setQuestions(d.subjects || {})).catch(() => {});
  }, []);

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

  const subject = data.subjects[picked];
  const chapters = subject.groups.flatMap((g) => g.chapters);
  const max = Math.max(...chapters.map(total), 1);
  const countFor = (name) => (questions[subject.id] || []).filter((q) => q.chapter === name).length;
  const top = chapters.filter((c) => total(c) > 0).sort((a, b) => total(b) - total(a)).slice(0, 3);

  return (
    <CareerPage>
      <ScreenHeader tone="board" icon="grid" eyebrow="BSE AP · 2026-27" title="SSC 2027 Blueprint" subtitle="Which chapters carry the most marks" />

      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="-mx-4 mb-4" contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}>
        {data.subjects.map((s, i) => (
          <Pressable
            key={s.id}
            onPress={() => setPicked(i)}
            accessibilityRole="tab"
            accessibilityState={{ selected: i === picked }}
            className={`min-h-[44px] justify-center rounded-full border px-4 ${i === picked ? "border-[#17694F] bg-[#17694F]" : "border-sg-border bg-white"}`}
          >
            <Text className={`text-[15px] font-sg-bold ${i === picked ? "text-[#F4EFE2]" : "text-sg-text"}`}>{s.name}</Text>
          </Pressable>
        ))}
      </ScrollView>

      <View className="mb-4 flex-row rounded-[14px] bg-sg-board p-3.5">
        {[
          [subject.marks, "marks"],
          [subject.time, "time"],
          [subject.questions, "questions"],
        ].map(([value, label]) => (
          <View key={label} className="flex-1 items-center">
            <Text className="text-[17px] font-sg-bold text-[#F2B632]">{value}</Text>
            <Text className="text-[12px] font-sg-medium text-[#B5C6BB]">{label}</Text>
          </View>
        ))}
      </View>

      {top.length ? (
        <View className="mb-4 rounded-[14px] border border-[#F2B632] bg-[#FDF5E2] p-3.5">
          <Text className="mb-1.5 text-[15px] font-sg-bold text-[#14342A]">⭐ Study these first</Text>
          {top.map((c) => (
            <Text key={c.name} className="text-[14px] leading-[21px] font-sg-medium text-[#3A3A22]">
              {c.name} — {marksText(c)}
            </Text>
          ))}
        </View>
      ) : null}

      <Text className="mb-1.5 text-[18px] font-sg-display text-sg-text">Question pattern</Text>
      <View className="mb-4 rounded-[14px] border border-sg-border bg-white px-3.5">
        {subject.pattern.map((p) => (
          <View key={p.label} className="min-h-[44px] flex-row items-center justify-between border-b border-sg-border py-2">
            <Text className="flex-1 pr-3 text-[15px] font-sg-medium text-sg-text">{p.label}</Text>
            <Text className="text-[14px] font-sg-bold text-sg-text">
              {p.count} Q · {p.marks} M
            </Text>
          </View>
        ))}
      </View>

      {subject.groups.map((g) => (
        <View key={g.name} className="mb-4">
          <Text className="mb-1.5 text-[18px] font-sg-display text-sg-text">{g.name}</Text>
          <View className="rounded-[14px] border border-sg-border bg-white px-3.5">
            {g.chapters.map((c) => (
              <ChapterRow
                key={c.name}
                chapter={c}
                max={max}
                count={countFor(c.name)}
                onPractise={() => navigation.navigate("ModelPaperQuestions", { subject: subject.id, chapter: c.name, te: c.te })}
              />
            ))}
          </View>
        </View>
      ))}

      {subject.note ? <Text className="mb-4 text-[13px] leading-[19px] font-sg-medium text-sg-muted">{subject.note}</Text> : null}

      <Text className="mb-1.5 text-[18px] font-sg-display text-sg-text">Practise the model papers</Text>
      {subject.papers.map((p) => (
        <Pressable
          key={p.url}
          onPress={() => navigation.navigate("ModelpaperPage", { url: p.url })}
          accessibilityRole="button"
          className="mb-2 min-h-[52px] flex-row items-center justify-between rounded-[14px] border border-sg-border bg-white px-3.5"
        >
          <Text className="flex-1 pr-3 text-[15px] font-sg-semibold text-sg-text">{p.label}</Text>
          <Ionicons name="document-text-outline" size={20} color="#17694F" />
        </Pressable>
      ))}

      <Text className="mt-4 text-center text-[12px] leading-[17px] font-sg-medium text-sg-muted">
        Source: {data.source}. StudyGarage is not an official board app.
      </Text>
    </CareerPage>
  );
}
