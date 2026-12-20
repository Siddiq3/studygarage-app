import AsyncStorage from "@react-native-async-storage/async-storage";

// Student details asked once before the first NMMS test, like the front of an exam answer sheet.
// Kept only on this phone: nothing is sent anywhere.
const KEY = "nmms_student_profile";

// Returns the TEXT key of the first problem, or null when the details can be saved.
export const profileProblem = (profile) => {
  if (!profile.name?.trim()) return "errName";
  if (!profile.className?.trim()) return "errClass";
  if (!profile.school?.trim()) return "errSchool";
  return null;
};

export const loadProfile = () =>
  AsyncStorage.getItem(KEY)
    .then((value) => (value ? JSON.parse(value) : null))
    .catch(() => null);

export const saveProfile = (profile) => {
  const next = { name: profile.name.trim(), className: profile.className.trim(), school: profile.school.trim() };
  return AsyncStorage.setItem(KEY, JSON.stringify(next))
    .catch(() => {})
    .then(() => next);
};
