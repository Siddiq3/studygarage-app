import React, { useCallback, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useFocusEffect } from "@react-navigation/native";
import ScreenLayoutContainer from "../../design-system/components/ScreenLayoutContainer";
import ScreenHeader from "../../design-system/components/ScreenHeader";
import SGEmptyState from "../../design-system/components/SGEmptyState";
import { classLabel, formatCount } from "./challengeLogic";
import { getNickname, leaderboardAudience, loadBoard } from "./leaderboardApi";
import { loadChallenge, loadResults } from "./challengeStore";
import NicknameCard from "./NicknameCard";

const MEDAL = { 1: "🥇", 2: "🥈", 3: "🥉" };

function Row({ row }) {
  return (
    <View
      className={`min-h-[52px] flex-row items-center rounded-[14px] border px-4 ${row.me ? "border-[#F2B632] bg-[#FFF4D6]" : "border-sg-border bg-sg-surface"}`}
    >
      <Text className="w-10 text-[16px] font-sg-bold text-sg-muted">{MEDAL[row.rank] || `#${row.rank}`}</Text>
      <Text className="flex-1 text-[16px] font-sg-semibold text-sg-text" numberOfLines={1}>
        {row.nickname}
        {row.me ? " (you)" : ""}
      </Text>
      <Text className="text-[16px] font-sg-bold text-[#17694F]">{row.points}</Text>
    </View>
  );
}

// "This week in 9th class": the top 50 Daily Challenge scores of the week, and where the student stands.
export default function LeaderboardScreen({ route }) {
  const { stateBoard = "Andhra Pradesh", classValue = "10thClass" } = route?.params || {};
  const audience = { stateBoard, classValue };
  const [state, setState] = useState({ loading: true });

  const load = useCallback(() => {
    let active = true;
    (async () => {
      const a = { stateBoard, classValue };
      const nickname = await getNickname();
      const [board, config] = await Promise.all([loadBoard(a, { withMe: !!nickname, maxAge: 30 * 1000 }), loadChallenge(a)]);
      const results = config ? await loadResults(config.id) : {};
      if (active) setState({ loading: false, board, nickname, results });
    })().catch(() => active && setState({ loading: false, board: null }));
    return () => {
      active = false;
    };
  }, [classValue, stateBoard]);

  useFocusEffect(load);

  const header = (
    <ScreenHeader
      tone="board"
      eyebrow="Weekly leaderboard"
      title={`This week in ${classLabel(classValue)}`}
      subtitle="Your Daily Challenge scores this week. A new week starts every Monday."
    />
  );

  if (!leaderboardAudience(audience)) {
    return (
      <ScreenLayoutContainer variant="home" contentClassName="px-4 pb-8" scroll>
        {header}
        <SGEmptyState icon="trophy-outline" title="No leaderboard for this class yet" subtitle="Keep playing the Daily Challenge!" />
      </ScreenLayoutContainer>
    );
  }

  if (state.loading) {
    return (
      <ScreenLayoutContainer variant="home" contentClassName="px-4 pb-8" scroll>
        {header}
        <ActivityIndicator color="#17694F" />
      </ScreenLayoutContainer>
    );
  }

  const { board, nickname, results } = state;
  if (!board) {
    return (
      <ScreenLayoutContainer variant="home" contentClassName="px-4 pb-8" scroll>
        {header}
        <SGEmptyState
          icon="cloud-offline-outline"
          title="Couldn't load the leaderboard"
          subtitle="Check your internet connection and try again."
          actionLabel="Retry"
          onActionPress={load}
        />
      </ScreenLayoutContainer>
    );
  }

  const me = board.me;
  const meInTop = board.top.some((r) => r.me);

  return (
    <ScreenLayoutContainer variant="home" contentClassName="px-4 pb-10" scroll>
      {header}

      {nickname ? (
        <View className="mb-4 rounded-[20px] bg-[#14342A] p-4">
          <Text className="text-[13px] font-sg-bold uppercase tracking-[1px] text-[#F2B632]">{nickname}</Text>
          <Text className="mt-1 text-[24px] leading-[30px] font-sg-display text-[#F4EFE2]">
            {me ? `You are #${me.rank}` : "Play today's challenge to get on the board"}
          </Text>
          <Text className="mt-0.5 text-[14px] leading-[20px] font-sg-medium text-[#B5C6BB]">
            {me
              ? `${me.points} points this week${board.players ? ` · ${formatCount(board.players)} students on the board` : ""}`
              : "Only days finished on their own date count."}
          </Text>
        </View>
      ) : (
        <View className="mb-4">
          <NicknameCard audience={audience} results={results} showSkip={false} onDone={load} />
        </View>
      )}

      {board.playedToday > 0 ? (
        <View className="mb-4 flex-row items-center">
          <Ionicons name="people" size={18} color="#17694F" />
          <Text className="ml-2 text-[14px] font-sg-semibold text-sg-muted">
            {formatCount(board.playedToday)} {board.playedToday === 1 ? "student" : "students"} in {classLabel(classValue)} played today
          </Text>
        </View>
      ) : null}

      {board.top.length ? (
        <View className="gap-2">
          {board.top.map((row, i) => (
            <Row key={`${i}-${row.nickname}`} row={row} />
          ))}
          {me && !meInTop ? (
            <>
              <Text className="py-1 text-center text-[16px] font-sg-bold text-sg-muted">⋯</Text>
              <Row row={{ rank: me.rank, nickname, points: me.points, me: true }} />
            </>
          ) : null}
        </View>
      ) : (
        <SGEmptyState icon="trophy-outline" title="Nobody on the board yet this week" subtitle="Finish today's challenge to be the first!" />
      )}

      <Text className="mt-5 text-[13px] leading-[19px] font-sg-medium text-sg-muted">
        Points are your first score on each day, counted only when you finish that day on its own date. Playing a day
        again doesn't add points. Only your nickname is shown.
      </Text>
    </ScreenLayoutContainer>
  );
}
