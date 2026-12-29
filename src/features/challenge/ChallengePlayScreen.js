import React, { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, Share, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import * as Haptics from "expo-haptics";
import ScreenLayoutContainer from "../../design-system/components/ScreenLayoutContainer";
import ScreenHeader from "../../design-system/components/ScreenHeader";
import SGEmptyState from "../../design-system/components/SGEmptyState";
import useInterstitialAd from "../../../InterstitialAdComponent";
import { useStreak } from "../../services/streak/useStreak";
import { badgesFor, classLabel, dayLabel, newBadges, prepareQuestions, streakOf, tally } from "./challengeLogic";
import { loadDay, reminderOn, saveResult, setReminder } from "./challengeStore";
// LEADERBOARD OFF: needs the Cloudflare server. To turn it on, uncomment every "LEADERBOARD OFF" part (see leaderboardApi.js).
// import { getNickname, leaderboardAudience } from "./leaderboardApi";
import { BadgeCelebration, loadSeenBadges, markBadgesSeen } from "./Badges";
// import NicknameCard from "./NicknameCard";
import { toLocalDateKey } from "../../utils/dateKey";

const PLAY_STORE = "https://play.google.com/store/apps/details?id=siddiqkolimidev.tenth_app";

const PROBLEM_TEXT = {
  offline: "Connect to the internet and play again today to get your coins and streak.",
  timeWrong: "Your phone's date looks wrong, so no coins this time. Set the correct date and play again today.",
};

function Option({ text, state, onPress }) {
  const look = {
    idle: ["border-sg-border bg-sg-surface", "#1D2A24", null],
    right: ["border-[#17694F] bg-[#E3F3EA]", "#0F4F39", "checkmark-circle"],
    wrong: ["border-[#B3261E] bg-[#FBE7E5]", "#8C1D17", "close-circle"],
    dim: ["border-sg-border bg-sg-surface opacity-60", "#1D2A24", null],
  }[state];
  return (
    <Pressable
      onPress={onPress}
      disabled={state !== "idle"}
      accessibilityRole="button"
      className={`min-h-[56px] flex-row items-center rounded-[14px] border-2 px-4 py-3 ${look[0]} active:opacity-80`}
    >
      <Text className="flex-1 text-[16px] leading-[22px] font-sg-semibold" style={{ color: look[1] }}>
        {text}
      </Text>
      {look[2] ? <Ionicons name={look[2]} size={22} color={look[1]} /> : null}
    </Pressable>
  );
}

// One day of the challenge: every question once, instant right/wrong, then the score, coins and mistakes.
export default function ChallengePlayScreen({ navigation, route }) {
  const { stateBoard, classValue, config, dayIndex } = route.params;
  const day = config.days[dayIndex];
  const audience = { stateBoard, classValue };
  const { markDailyQuizCompleted } = useStreak();
  const { showAd } = useInterstitialAd();

  const [questions, setQuestions] = useState(null);
  const [failed, setFailed] = useState(false);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState(null);
  const [mistakes, setMistakes] = useState([]);
  const [score, setScore] = useState(0);
  const [result, setResult] = useState(null);
  const [askReminder, setAskReminder] = useState(false);
  // const [askNickname, setAskNickname] = useState(false);
  const [celebrate, setCelebrate] = useState([]);
  const answers = useRef([]);
  const saving = useRef(false);

  const fetchQuestions = () => {
    setFailed(false);
    setQuestions(null);
    loadDay(audience, config, day)
      .then((data) => setQuestions(prepareQuestions(data?.results)))
      .catch(() => setFailed(true));
  };
  useEffect(fetchQuestions, []); // eslint-disable-line react-hooks/exhaustive-deps

  const choose = (option) => {
    const q = questions[index];
    const right = option === q.answer;
    setPicked(option);
    answers.current.push({ subject: q.subject, right });
    if (right) setScore((v) => v + 1);
    else setMistakes((list) => [...list, { ...q, picked: option }]);
    Haptics.notificationAsync(right ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Error).catch(() => {});
  };

  const next = async () => {
    if (index + 1 < questions.length) {
      setIndex(index + 1);
      setPicked(null);
      return;
    }
    if (saving.current) return;
    saving.current = true;
    const saved = await saveResult(audience, config, day, score, questions.length, tally(answers.current));
    reminderOn(config.id).then((on) => setAskReminder(!on && config.days.some((d) => d.date > day.date))).catch(() => {});
    Promise.resolve(markDailyQuizCompleted()).catch(() => {});
    setResult({ ...saved, streak: streakOf(config, saved.results, toLocalDateKey()) });

    // LEADERBOARD OFF
    // The first on-time play asks once for a leaderboard nickname; "Not now" is remembered.
    // if (saved.onTime && leaderboardAudience(audience)) {
      // getNickname().then((name) => setAskNickname(name === null)).catch(() => {});
    // }
    // Badges earned by this play, celebrated once.
    const fresh = newBadges(badgesFor(config, saved.results), await loadSeenBadges(config.id));
    if (fresh.length) {
      setCelebrate(fresh);
      markBadgesSeen(config.id, fresh.map((b) => b.id)).catch(() => {});
    }
  };

  const share = () => {
    const total = questions.length;
    Share.share({
      message: `🔥 I scored ${score}/${total} in Day ${dayIndex + 1} of the ${config.title || "Daily Challenge"} on StudyGarage! Can you beat me?\n${PLAY_STORE}`,
    }).catch(() => {});
  };

  const turnOnReminder = async () => {
    const on = await setReminder(config, result.results, true).catch(() => false);
    setAskReminder(!on);
  };

  const leave = () => {
    showAd?.();
    navigation.goBack();
  };

  const header = (
    <ScreenHeader
      tone="board"
      eyebrow={`${config.title || "Daily challenge"}`}
      title={`Day ${dayIndex + 1} · ${dayLabel(day.date)}`}
      className="mb-4"
    />
  );

  if (failed || (questions && questions.length === 0)) {
    return (
      <ScreenLayoutContainer variant="home" contentClassName="px-4 pb-8" scroll>
        {header}
        <SGEmptyState
          icon="cloud-offline-outline"
          title="Couldn't load today's questions"
          subtitle="Check your internet connection and try again."
          actionLabel="Retry"
          onActionPress={fetchQuestions}
        />
      </ScreenLayoutContainer>
    );
  }

  if (!questions) {
    return (
      <ScreenLayoutContainer variant="home" contentClassName="px-4 pb-8" scroll>
        {header}
        <ActivityIndicator color="#17694F" />
      </ScreenLayoutContainer>
    );
  }

  if (result) {
    const total = questions.length;
    const ratio = score / total;
    const message = ratio === 1 ? "Perfect score! 🏆" : ratio >= 0.7 ? "Great work! 🎉" : ratio >= 0.4 ? "Good try! Keep going 💪" : "Keep practising, you'll get there 📚";
    return (
      <ScreenLayoutContainer variant="home" contentClassName="px-4 pb-10" scroll>
        {header}
        <View className="items-center rounded-[20px] bg-[#14342A] px-4 py-6">
          <Text className="text-[15px] font-sg-bold text-[#F2B632]">{message}</Text>
          <Text className="mt-1 text-[48px] leading-[56px] font-sg-display text-[#F4EFE2]">
            {score}/{total}
          </Text>
          {result.coins ? <Text className="mt-1 text-[16px] font-sg-bold text-[#F2B632]">+{result.coins} coins</Text> : null}
          {result.streak ? (
            <Text className="mt-2 text-[15px] font-sg-semibold text-[#F4EFE2]">🔥 {result.streak}-day streak</Text>
          ) : null}
          {result.board?.me ? (
            <Text className="mt-1 text-[15px] font-sg-bold text-[#F2B632]">
              🏆 #{result.board.me.rank} in {classLabel(classValue)} this week
            </Text>
          ) : null}
          {result.problem ? (
            <Text className="mt-3 text-center text-[13px] leading-[19px] font-sg-medium text-[#B5C6BB]">{PROBLEM_TEXT[result.problem]}</Text>
          ) : null}
        </View>

        <BadgeCelebration badges={celebrate} onClose={() => setCelebrate([])} />

        {/* LEADERBOARD OFF
        {askNickname ? (
          <View className="mt-3">
            <NicknameCard
              audience={audience}
              results={result.results}
              onDone={({ joined, me }) => {
                setAskNickname(false);
                if (joined && me) setResult((r) => ({ ...r, board: { ...(r.board || {}), me } }));
              }}
            />
          </View>
        ) : null}
        */}

        <Pressable
          onPress={share}
          accessibilityRole="button"
          className="mt-3 min-h-[50px] flex-row items-center justify-center rounded-[14px] bg-[#25D366] active:opacity-90"
        >
          <Ionicons name="share-social" size={20} color="#fff" />
          <Text className="ml-2 text-[16px] font-sg-bold text-white">Challenge your friends</Text>
        </Pressable>

        {askReminder ? (
          <View className="mt-3 flex-row items-center rounded-[16px] border border-[#F2B632] bg-[#FFF4D6] p-4">
            <Ionicons name="notifications" size={22} color="#9A6400" />
            <Text className="ml-3 flex-1 text-[14px] leading-[20px] font-sg-semibold text-[#5B4300]">
              Don't miss tomorrow's set. Get a reminder at 7 pm?
            </Text>
            <Pressable onPress={turnOnReminder} accessibilityRole="button" className="ml-2 min-h-[44px] justify-center rounded-[12px] bg-[#14342A] px-3">
              <Text className="text-[14px] font-sg-bold text-[#F2B632]">Remind me</Text>
            </Pressable>
          </View>
        ) : null}

        {mistakes.length ? (
          <>
            <Text className="mb-2 mt-5 text-[18px] font-sg-display text-sg-text">Check your mistakes</Text>
            <View className="gap-2.5">
              {mistakes.map((m, i) => (
                <View key={`${i}-${m.text}`} className="rounded-[16px] border border-sg-border bg-sg-surface p-4">
                  {m.subject ? <Text className="text-[12px] font-sg-bold uppercase text-[#17694F]">{m.subject}</Text> : null}
                  <Text className="mt-0.5 text-[15px] leading-[21px] font-sg-semibold text-sg-text">{m.text}</Text>
                  <Text className="mt-2 text-[14px] font-sg-medium text-[#8C1D17]">Your answer: {m.picked}</Text>
                  <Text className="mt-0.5 text-[14px] font-sg-bold text-[#0F4F39]">Correct: {m.answer}</Text>
                </View>
              ))}
            </View>
          </>
        ) : null}

        {/* LEADERBOARD OFF
        {leaderboardAudience(audience) ? (
          <Pressable
            onPress={() => navigation.navigate("LeaderboardScreen", { stateBoard, classValue })}
            accessibilityRole="button"
            className="mt-6 min-h-[52px] flex-row items-center justify-center rounded-[14px] border-2 border-[#14342A] active:opacity-80"
          >
            <Text className="text-[17px] font-sg-bold text-[#14342A]">🏆 See the {classLabel(classValue)} leaderboard</Text>
          </Pressable>
        ) : null}
        */}

        <Pressable
          onPress={leave}
          accessibilityRole="button"
          className="mt-3 min-h-[52px] items-center justify-center rounded-[14px] bg-[#F2B632] active:opacity-90"
        >
          <Text className="text-[17px] font-sg-bold text-[#14342A]">Back to challenge</Text>
        </Pressable>
      </ScreenLayoutContainer>
    );
  }

  const q = questions[index];
  const optionState = (option) =>
    picked === null ? "idle" : option === q.answer ? "right" : option === picked ? "wrong" : "dim";

  return (
    <ScreenLayoutContainer variant="home" contentClassName="px-4 pb-10" scroll>
      {header}
      <View className="mb-3 flex-row items-center justify-between">
        <Text className="text-[14px] font-sg-bold text-sg-muted">
          Question {index + 1} of {questions.length}
        </Text>
        <Text className="text-[14px] font-sg-bold text-[#17694F]">Score {score}</Text>
      </View>
      <View className="mb-4 h-2 overflow-hidden rounded-full bg-[#E7E1D2]">
        <View className="h-2 rounded-full bg-[#17694F]" style={{ width: `${Math.round(((index + (picked ? 1 : 0)) / questions.length) * 100)}%` }} />
      </View>

      <View className="mb-4 rounded-[18px] border border-sg-border bg-sg-surface p-4">
        {q.subject ? (
          <View className="mb-2 self-start rounded-[8px] bg-[#17694F] px-2 py-0.5">
            <Text className="text-[12px] font-sg-bold text-white">{q.subject}</Text>
          </View>
        ) : null}
        <Text className="text-[18px] leading-[26px] font-sg-semibold text-sg-text">{q.text}</Text>
      </View>

      <View className="gap-2.5">
        {q.options.map((option) => (
          <Option key={option} text={option} state={optionState(option)} onPress={() => choose(option)} />
        ))}
      </View>

      {picked !== null ? (
        <Pressable
          onPress={next}
          accessibilityRole="button"
          className="mt-5 min-h-[52px] items-center justify-center rounded-[14px] bg-[#14342A] active:opacity-90"
        >
          <Text className="text-[17px] font-sg-bold text-[#F4EFE2]">{index + 1 < questions.length ? "Next question" : "See my score"}</Text>
        </Pressable>
      ) : null}
    </ScreenLayoutContainer>
  );
}
