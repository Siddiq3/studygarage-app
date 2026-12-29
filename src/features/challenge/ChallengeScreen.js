import React, { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, Switch, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import * as Haptics from "expo-haptics";
import { useFocusEffect } from "@react-navigation/native";
import ScreenLayoutContainer from "../../design-system/components/ScreenLayoutContainer";
import ScreenHeader from "../../design-system/components/ScreenHeader";
import SGEmptyState from "../../design-system/components/SGEmptyState";
import { toLocalDateKey } from "../../utils/dateKey";
import { badgesFor, coinsPerDay, dayLabel, dayState, subjectStats, summary } from "./challengeLogic";
import { loadChallenge, loadResults, reminderOn, setReminder, syncReminders } from "./challengeStore";
// LEADERBOARD OFF: needs the Cloudflare server. To turn it on, uncomment every "LEADERBOARD OFF" part (see leaderboardApi.js).
// import { getNickname, leaderboardAudience, loadBoard } from "./leaderboardApi";
import { BadgeGrid } from "./Badges";

const STATE_STYLE = {
  done: { icon: "checkmark-circle", color: "#17694F" },
  today: { icon: "flash", color: "#C4551A" },
  missed: { icon: "refresh-circle", color: "#6B756F" },
  locked: { icon: "lock-closed", color: "#A9A293" },
};

function Stat({ value, label }) {
  return (
    <View className="flex-1 items-center rounded-[16px] border border-sg-border bg-sg-surface px-2 py-3">
      <Text className="text-[24px] leading-[30px] font-sg-display text-sg-text">{value}</Text>
      <Text className="mt-0.5 text-center text-[12px] leading-[16px] font-sg-semibold text-sg-muted">{label}</Text>
    </View>
  );
}

// The challenge page: countdown, streak, today's set, the 7 pm reminder and every day of the challenge.
export default function ChallengeScreen({ navigation, route }) {
  const { stateBoard = "Andhra Pradesh", classValue = "10thClass" } = route?.params || {};
  const [state, setState] = useState({ loading: true });
  const [reminder, setReminderState] = useState(false);
  // const [board, setBoard] = useState(null);

  const load = useCallback(() => {
    let active = true;
    (async () => {
      const config = await loadChallenge({ stateBoard, classValue });
      if (!config) return active && setState({ loading: false, config: null });
      const [results, on] = await Promise.all([loadResults(config.id), reminderOn(config.id)]);
      if (!active) return;
      setState({ loading: false, config, results, today: toLocalDateKey() });
      setReminderState(on);
      syncReminders(config, results).catch(() => {});
      // LEADERBOARD OFF (also import classLabel and formatCount from challengeLogic)
      // const nickname = await getNickname();
      // const data = await loadBoard({ stateBoard, classValue }, { withMe: !!nickname, maxAge: 2 * 60 * 1000 });
      // if (active) setBoard(data && data.today === toLocalDateKey() ? data : null);
    })().catch(() => active && setState({ loading: false, config: null }));
    return () => {
      active = false;
    };
  }, [classValue, stateBoard]);

  useFocusEffect(load);

  const play = (index) => {
    Haptics.selectionAsync().catch(() => {});
    navigation.navigate("ChallengePlayScreen", { stateBoard, classValue, config: state.config, dayIndex: index });
  };

  const toggleReminder = async (on) => {
    setReminderState(on);
    const result = await setReminder(state.config, state.results, on).catch(() => false);
    setReminderState(result);
  };

  if (state.loading) {
    return (
      <ScreenLayoutContainer variant="home" contentClassName="px-4 pb-8" scroll>
        <ScreenHeader tone="board" eyebrow="Daily challenge" title="Loading…" />
        <ActivityIndicator color="#17694F" />
      </ScreenLayoutContainer>
    );
  }

  if (!state.config) {
    return (
      <ScreenLayoutContainer variant="home" contentClassName="px-4 pb-8" scroll>
        <ScreenHeader tone="board" eyebrow="Daily challenge" title="No challenge right now" />
        <SGEmptyState
          icon="flash-outline"
          title="Couldn't load the challenge"
          subtitle="Check your internet connection and try again."
          actionLabel="Retry"
          onActionPress={load}
        />
      </ScreenLayoutContainer>
    );
  }

  const { config, results, today } = state;
  const s = summary(config, results, today);
  const exam = config.examName || "the exam";
  const coins = coinsPerDay(config);
  const todayDay = s.index >= 0 ? config.days[s.index] : null;
  const subjects = subjectStats(results);
  const weakest = subjects.length > 1 ? subjects[subjects.length - 1] : null;
  // const hasBoard = !!leaderboardAudience({ stateBoard, classValue });

  return (
    <ScreenLayoutContainer variant="home" contentClassName="px-4 pb-10" scroll>
      <ScreenHeader
        tone="board"
        eyebrow="Daily challenge"
        title={config.title || "Daily Challenge"}
        subtitle={config.subtitle || "A few questions every day from all subjects"}
      />

      <View className="mb-4 flex-row gap-2.5">
        <Stat value={`🔥 ${s.streak}`} label="day streak" />
        <Stat value={`${s.done}/${s.total}`} label="days done" />
        <Stat value={s.toExam > 0 ? s.toExam : "—"} label={s.toExam > 0 ? `days to ${exam}` : s.toExam === 0 ? `${exam} today` : `${exam} over`} />
      </View>

      <View className="mb-4 rounded-[20px] bg-[#14342A] p-4">
        {todayDay ? (
          <>
            <Text className="text-[13px] font-sg-bold uppercase tracking-[1px] text-[#F2B632]">
              Today · Day {s.dayNumber} · {dayLabel(today)}
            </Text>
            <Text className="mt-1 text-[22px] leading-[28px] font-sg-display text-[#F4EFE2]">
              {s.todayDone ? `Done! You scored ${s.todayResult.score}/${s.todayResult.total}` : "Your questions are ready"}
            </Text>
            <Text className="mt-1 text-[14px] leading-[20px] font-sg-medium text-[#B5C6BB]">
              {s.todayDone
                ? s.nextDate
                  ? `Come back ${dayLabel(s.nextDate)} for Day ${s.dayNumber + 1}. Don't break your streak!`
                  : `That was the last day. All the best for ${exam}!`
                : `About 5 minutes.${coins ? ` Finish today to earn +${coins} coins` : ""}${s.streak ? ` and make it a ${s.streak + 1}-day streak.` : coins ? "." : ""}`}
            </Text>
            <Pressable
              onPress={() => play(s.index)}
              accessibilityRole="button"
              className="mt-4 min-h-[50px] items-center justify-center rounded-[14px] bg-[#F2B632] active:opacity-90"
            >
              <Text className="text-[17px] font-sg-bold text-[#14342A]">{s.todayDone ? "Play again" : "Start Day " + s.dayNumber}</Text>
            </Pressable>
          </>
        ) : (
          <>
            <Text className="text-[13px] font-sg-bold uppercase tracking-[1px] text-[#F2B632]">{dayLabel(today)}</Text>
            <Text className="mt-1 text-[20px] leading-[26px] font-sg-display text-[#F4EFE2]">
              {s.beforeStart ? `Day 1 opens ${dayLabel(config.days[0].date)}` : `No new set today. Practise any day below.`}
            </Text>
          </>
        )}
      </View>

      {/* LEADERBOARD OFF
      {board?.playedToday >= 2 ? (
        <View className="-mt-1 mb-4 flex-row items-center justify-center">
          <Ionicons name="people" size={18} color="#17694F" />
          <Text className="ml-2 text-[14px] font-sg-semibold text-sg-muted">
            {formatCount(board.playedToday)} students in {classLabel(classValue)} played today
          </Text>
        </View>
      ) : null}
      */}

      {/* LEADERBOARD OFF
      {hasBoard ? (
        <Pressable
          onPress={() => navigation.navigate("LeaderboardScreen", { stateBoard, classValue })}
          accessibilityRole="button"
          className="mb-4 min-h-[60px] flex-row items-center rounded-[16px] border border-[#F2B632] bg-[#FFF4D6] px-4 py-3 active:opacity-80"
        >
          <Text className="text-[26px]">🏆</Text>
          <View className="ml-3 flex-1">
            <Text className="text-[16px] font-sg-bold text-[#3D2E00]">Weekly leaderboard</Text>
            <Text className="text-[13px] font-sg-medium text-[#5B4300]">
              {board?.me ? `You are #${board.me.rank} in ${classLabel(classValue)} with ${board.me.points} points` : `See who's top in ${classLabel(classValue)} this week`}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#5B4300" />
        </Pressable>
      ) : null}
      */}

      <View className="mb-5 flex-row items-center rounded-[16px] border border-sg-border bg-sg-surface px-4 py-3">
        <Ionicons name="notifications-outline" size={22} color="#17694F" />
        <View className="ml-3 flex-1">
          <Text className="text-[16px] font-sg-bold text-sg-text">Remind me at 7 pm</Text>
          <Text className="text-[13px] font-sg-medium text-sg-muted">Only on days you haven't played yet</Text>
        </View>
        <Switch value={reminder} onValueChange={toggleReminder} trackColor={{ true: "#17694F" }} />
      </View>

      <BadgeGrid badges={badgesFor(config, results)} />

      {subjects.length ? (
        <View className="mb-5 rounded-[18px] border border-sg-border bg-sg-surface p-4">
          <Text className="text-[18px] font-sg-display text-sg-text">Your subjects</Text>
          {weakest && weakest.percent < 80 ? (
            <Text className="mt-0.5 text-[14px] leading-[20px] font-sg-semibold text-[#C4551A]">
              Practise more {weakest.subject} before {exam}: you got {weakest.percent}% right.
            </Text>
          ) : (
            <Text className="mt-0.5 text-[14px] font-sg-medium text-sg-muted">From your first try on each day</Text>
          )}
          <View className="mt-3 gap-2.5">
            {subjects.map((sub) => (
              <View key={sub.subject}>
                <View className="flex-row justify-between">
                  <Text className="text-[14px] font-sg-semibold text-sg-text">{sub.subject}</Text>
                  <Text className="text-[14px] font-sg-bold text-sg-muted">
                    {sub.right}/{sub.total} · {sub.percent}%
                  </Text>
                </View>
                <View className="mt-1 h-2 overflow-hidden rounded-full bg-[#E7E1D2]">
                  <View
                    className="h-2 rounded-full"
                    style={{ width: `${sub.percent}%`, backgroundColor: sub.percent >= 70 ? "#17694F" : sub.percent >= 40 ? "#F2B632" : "#C4551A" }}
                  />
                </View>
              </View>
            ))}
          </View>
        </View>
      ) : null}

      <Text className="mb-2 text-[18px] font-sg-display text-sg-text">All days</Text>
      <View className="gap-2">
        {config.days.map((day, i) => {
          const st = dayState(day, results, today);
          const style = STATE_STYLE[st];
          const r = results[day.date];
          const right =
            st === "done" ? `${r.score}/${r.total}` : st === "today" ? "Play" : st === "missed" ? "Practise" : "Locked";
          return (
            <Pressable
              key={day.date}
              disabled={st === "locked"}
              onPress={() => play(i)}
              accessibilityRole="button"
              accessibilityState={{ disabled: st === "locked" }}
              className={`min-h-[56px] flex-row items-center rounded-[14px] border px-4 ${
                st === "today" ? "border-[#F2B632] bg-[#FFF4D6]" : "border-sg-border bg-sg-surface"
              } ${st === "locked" ? "opacity-60" : "active:opacity-80"}`}
            >
              <Ionicons name={style.icon} size={22} color={style.color} />
              <Text className="ml-3 flex-1 text-[16px] font-sg-semibold text-sg-text">
                Day {i + 1} · {dayLabel(day.date)}
              </Text>
              <Text className="text-[14px] font-sg-bold" style={{ color: style.color }}>
                {right}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Text className="mt-5 text-[13px] leading-[19px] font-sg-medium text-sg-muted">
        Questions are from StudyGarage's {exam} practice papers.{coins ? ` Coins are given once a day, only when you finish a day on its own date (internet needed).` : ""} Missed days stay open for practice.
      </Text>
    </ScreenLayoutContainer>
  );
}
