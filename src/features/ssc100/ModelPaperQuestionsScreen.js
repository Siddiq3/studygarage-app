import React, { useEffect, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import ScreenHeader from "../../design-system/components/ScreenHeader";
import { CareerPage } from "../career/careerUi";
import { loadFile } from "./ssc100Store";

// One chapter's questions from the official 2027 model papers (quizdata/ssc100/mp27-questions.json).
export default function ModelPaperQuestionsScreen({ route }) {
  const { subject, chapter, te } = route.params;
  const [items, setItems] = useState(null);

  useEffect(() => {
    loadFile("mp27-questions.json")
      .then((d) => setItems((d.subjects[subject] || []).filter((q) => q.chapter === chapter)))
      .catch(() => setItems([]));
  }, [subject, chapter]);

  return (
    <CareerPage>
      <ScreenHeader tone="board" icon="create" eyebrow="2027 model paper questions" title={chapter} subtitle={te} />
      {!items ? (
        <View className="items-center py-10">
          <ActivityIndicator color="#17694F" />
        </View>
      ) : items.length ? (
        <>
          <Text className="mb-3 text-[14px] leading-[20px] font-sg-medium text-sg-muted">
            These questions are from BSE's official model papers. Write your answer in a notebook, then check it with your textbook.
          </Text>
          {items.map((q) => (
            <View key={q.id} className="mb-3 rounded-[14px] border border-sg-border bg-white p-3.5">
              <Text className="mb-1 text-[13px] font-sg-bold text-[#17694F]">
                Paper {q.paper} · Q{q.q} · {q.marks} {q.marks === 1 ? "mark" : "marks"}
              </Text>
              <Text className="text-[16px] leading-[23px] font-sg-semibold text-sg-text">{q.question}</Text>
              {q.options?.map((o, i) => (
                <Text key={i} className="mt-1 pl-2 text-[15px] leading-[22px] font-sg-medium text-sg-text">
                  {String.fromCharCode(65 + i)}) {o}
                </Text>
              ))}
            </View>
          ))}
        </>
      ) : (
        <Text className="py-6 text-[15px] font-sg-medium text-sg-muted">No questions from this chapter in the model papers.</Text>
      )}
    </CareerPage>
  );
}
