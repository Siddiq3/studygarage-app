import AsyncStorage from "@react-native-async-storage/async-storage";
import { OneSignal } from "react-native-onesignal";

// OneSignal tags for the student's board and class, so a push can go to "AP 9th" from the OneSignal dashboard:
// Audience > Segments (or a message's filters) > User Tag "board" is "AP" AND User Tag "class" is "9th".
// Only the board and class are sent: nothing personal. Tags are sent again only when they change.
const SENT_KEY = "sg_push_audience_tags";
const BOARD = { "Andhra Pradesh": "AP", Telangana: "TS", Karnataka: "KA" };

export const audienceTags = (stateBoard, classValue) => {
  const board = BOARD[stateBoard] || String(stateBoard || "").trim().slice(0, 20);
  const cls = String(classValue || "").trim().replace(/class$/i, "").toLowerCase() || "unknown"; // "9thClass" -> "9th"
  return { board, class: cls };
};

export async function syncAudienceTags(stateBoard, classValue) {
  if (!stateBoard || !classValue) return;
  const tags = audienceTags(stateBoard, classValue);
  const value = JSON.stringify(tags);
  if ((await AsyncStorage.getItem(SENT_KEY).catch(() => null)) === value) return;
  OneSignal.User.addTags(tags);
  await AsyncStorage.setItem(SENT_KEY, value).catch(() => {});
}
