import { useCallback, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect } from "@react-navigation/native";

const GOAL_KEY = "ssc27Goal";
const MEDIUM_KEY = "ssc27Medium";

// The student's goal (pass / good / top) and paper medium (em / tm), shared by the hub and subject pages.
// Re-read on focus so a change on one page shows on the other.
export default function useSsc27Prefs() {
  const [goal, setGoalState] = useState(null);
  const [medium, setMediumState] = useState("em");

  useFocusEffect(
    useCallback(() => {
      let active = true;
      AsyncStorage.multiGet([GOAL_KEY, MEDIUM_KEY])
        .then(([[, g], [, m]]) => {
          if (!active) return;
          setGoalState(g || null);
          setMediumState(m === "tm" ? "tm" : "em");
        })
        .catch(() => {});
      return () => {
        active = false;
      };
    }, [])
  );

  const setGoal = (next) => {
    setGoalState(next);
    AsyncStorage.setItem(GOAL_KEY, next).catch(() => {});
  };
  const setMedium = (next) => {
    setMediumState(next);
    AsyncStorage.setItem(MEDIUM_KEY, next).catch(() => {});
  };
  return { goal, setGoal, medium, setMedium };
}
