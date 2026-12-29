import React, { useCallback, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { toLocalDateKey } from "../../utils/dateKey";
import { coinsPerDay, dayLabel, dayState, isActive, summary } from "./challengeLogic";
import { loadChallenge, loadResults } from "./challengeStore";
// LEADERBOARD OFF: needs the Cloudflare server. To turn it on, uncomment every "LEADERBOARD OFF" part (see leaderboardApi.js).
// import { getNickname, loadBoard } from "./leaderboardApi";

// Home card for a class with a Daily Challenge on GitHub: today's day, the streak, the student's weekly rank,
// how many in the class played today, one tap to play. Shows nothing when the class has no challenge or it is over.
export default function ChallengeCard({ navigation, stateBoard, classValue }) {
  const [state, setState] = useState(null);
  // const [board, setBoard] = useState(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      const audience = { stateBoard, classValue };
      loadChallenge(audience)
        .then(async (config) => {
          const today = toLocalDateKey();
          if (!config || !isActive(config, today)) return active && setState(null);
          const results = await loadResults(config.id);
          if (active) setState({ config, results, today, s: summary(config, results, today) });
          // LEADERBOARD OFF
          // The leaderboard comes second and from a copy kept on the phone for a while, so the card never waits on it.
          // const nickname = await getNickname();
          // const data = await loadBoard(audience, { withMe: !!nickname, maxAge: 15 * 60 * 1000 });
          // if (active) setBoard(data && data.today === today ? data : null);
        })
        .catch(() => {});
      return () => {
        active = false;
      };
    }, [classValue, stateBoard])
  );

  if (!state) return null;
  const { config, results, today, s } = state;
  const exam = config.examName || "Exam";
  const title = s.beforeStart
    ? `Starts ${dayLabel(config.days[0].date)}`
    : s.index < 0
      ? `${s.done} of ${s.total} days done`
      : s.todayDone
        ? `Day ${s.dayNumber} done · ${s.todayResult.score}/${s.todayResult.total} ✓`
        : `Day ${s.dayNumber} · ${config.questionsLabel || "today's questions"}`;
  const line = [
    s.toExam > 0 ? `${exam} in ${s.toExam} day${s.toExam === 1 ? "" : "s"}` : s.toExam === 0 ? `${exam} starts today. All the best!` : "",
    s.todayDone && s.nextDate ? `Next set ${dayLabel(s.nextDate)}` : "",
  ]
    .filter(Boolean)
    .join(" · ");
  const cta = s.index >= 0 && !s.todayDone ? "Start now" : "Open";
  // LEADERBOARD OFF (also import classLabel and formatCount from challengeLogic)
  // const social = [
    // board?.me ? `🏆 #${board.me.rank} in ${classLabel(classValue)} this week` : "",
    // board?.playedToday >= 2 ? `${formatCount(board.playedToday)} played today` : "",
  // ]
    // .filter(Boolean)
    // .join(" · ");

  return (
    <Pressable
      onPress={() => navigation.navigate("ChallengeScreen", { stateBoard, classValue })}
      accessibilityRole="button"
      accessibilityLabel={`${config.title}. ${title}`}
      className="mb-5 overflow-hidden rounded-[20px] bg-[#14342A] p-4 active:opacity-90"
    >
      <View className="flex-row items-center justify-between">
        <Text className="text-[13px] font-sg-bold uppercase tracking-[1px] text-[#F2B632]">🔥 {config.title}</Text>
        {s.streak > 0 ? (
          <View className="rounded-full bg-[#C4551A] px-2.5 py-0.5">
            <Text className="text-[12px] font-sg-bold text-white">{s.streak}-day streak</Text>
          </View>
        ) : null}
      </View>
      <Text className="mt-1.5 text-[21px] leading-[27px] font-sg-display text-[#F4EFE2]">{title}</Text>
      {line ? <Text className="mt-0.5 text-[14px] leading-[20px] font-sg-medium text-[#B5C6BB]">{line}</Text> : null}
      {/* LEADERBOARD OFF
      {social ? <Text className="mt-1 text-[14px] leading-[20px] font-sg-bold text-[#F2B632]">{social}</Text> : null}
      */}

      <View className="mt-3 flex-row flex-wrap gap-1.5">
        {config.days.map((day) => {
          const st = dayState(day, results, today);
          const bg = st === "done" ? "#8FD9B4" : st === "today" ? "#F2B632" : st === "missed" ? "#5B6F64" : "#2A4A3D";
          return <View key={day.date} className="h-2 flex-1 rounded-full" style={{ backgroundColor: bg, minWidth: 14 }} />;
        })}
      </View>

      <View className="mt-3 flex-row items-center justify-between">
        <Text className="flex-1 pr-3 text-[13px] font-sg-semibold text-[#B5C6BB]">
          {s.done}/{s.total} days{coinsPerDay(config) ? ` · +${coinsPerDay(config)} coins a day` : ""}
        </Text>
        <View className="min-h-[44px] justify-center rounded-[12px] bg-[#F2B632] px-4">
          <Text className="text-[15px] font-sg-bold text-[#14342A]">{cta}</Text>
        </View>
      </View>
    </Pressable>
  );
}
