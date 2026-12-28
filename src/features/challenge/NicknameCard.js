import React, { useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import SGInput from "../../design-system/components/SGInput";
import { classLabel, nicknameProblem } from "./challengeLogic";
import { joinLeaderboard, skipNickname } from "./leaderboardApi";

const PROBLEM = {
  nickname: "Please pick a different nickname.",
  offline: "Couldn't join. Check your internet connection and try again.",
};

// Asks for a leaderboard nickname. Students are minors, so it is only a nickname they type (3-15 letters):
// no real name, phone or email. "Not now" means no leaderboard entry; they can join later from the leaderboard.
export default function NicknameCard({ audience, results, onDone, showSkip = true }) {
  const [name, setName] = useState("");
  const [problem, setProblem] = useState(null);
  const [busy, setBusy] = useState(false);

  const join = async () => {
    const local = nicknameProblem(name);
    if (local) return setProblem(local);
    setBusy(true);
    const result = await joinLeaderboard(audience, name.trim(), results);
    setBusy(false);
    if (!result.ok) return setProblem(PROBLEM[result.problem] || PROBLEM.offline);
    onDone?.({ joined: true, nickname: name.trim(), me: result.me });
  };

  const skip = async () => {
    await skipNickname();
    onDone?.({ joined: false });
  };

  return (
    <View className="rounded-[18px] border border-[#F2B632] bg-[#FFF4D6] p-4">
      <View className="flex-row items-center">
        <Ionicons name="trophy" size={22} color="#9A6400" />
        <Text className="ml-2 flex-1 text-[17px] font-sg-display text-[#3D2E00]">
          Join the {classLabel(audience.classValue)} leaderboard
        </Text>
      </View>
      <Text className="mt-1 text-[14px] leading-[20px] font-sg-medium text-[#5B4300]">
        Pick a nickname. Everyone in your class sees it, so don't use your full name.
      </Text>
      <SGInput
        className="mt-3"
        value={name}
        onChangeText={(text) => {
          setName(text.replace(/[^A-Za-z]/g, "").slice(0, 15));
          setProblem(null);
        }}
        placeholder="Nickname, e.g. MathsKing"
        autoCapitalize="words"
        autoCorrect={false}
        maxLength={15}
        returnKeyType="done"
        onSubmitEditing={join}
        accessibilityLabel="Leaderboard nickname"
      />
      {problem ? <Text className="mt-1.5 text-[13px] font-sg-semibold text-[#8C1D17]">{problem}</Text> : null}
      <View className="mt-3 flex-row gap-2">
        {showSkip ? (
          <Pressable onPress={skip} accessibilityRole="button" className="min-h-[48px] flex-1 items-center justify-center rounded-[12px] border border-[#C9B07A] active:opacity-80">
            <Text className="text-[15px] font-sg-bold text-[#5B4300]">Not now</Text>
          </Pressable>
        ) : null}
        <Pressable
          onPress={join}
          disabled={busy}
          accessibilityRole="button"
          className="min-h-[48px] flex-1 items-center justify-center rounded-[12px] bg-[#14342A] active:opacity-90"
        >
          {busy ? <ActivityIndicator color="#F2B632" /> : <Text className="text-[15px] font-sg-bold text-[#F2B632]">Join</Text>}
        </Pressable>
      </View>
    </View>
  );
}
