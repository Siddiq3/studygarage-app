// Picks the order of questions so a student who opens a quiz again sees new questions first.
// No React Native imports, so the logic can be checked with plain Node.

// Enough for every question of a big chapter or a job exam, while keeping the saved list small.
export const MAX_SEEN_IDS = 3000;

export const shuffleList = (items, random = Math.random) => {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1));
    [copy[index], copy[swap]] = [copy[swap], copy[index]];
  }
  return copy;
};

export const parseSeenIds = (rawValue) => {
  if (!rawValue) return [];
  try {
    const parsed = JSON.parse(rawValue);
    return Array.isArray(parsed) ? parsed.map((item) => String(item)).filter(Boolean) : [];
  } catch (_error) {
    return [];
  }
};

// seenIds runs from seen longest ago to seen last. idsOf(item) gives the question's id first,
// then any older ids it was saved under, so history from earlier app versions still counts.
// Questions never seen come first, shuffled. Then come the seen ones, the one seen longest ago
// first, so a quiz never stops short and never opens with what the student just answered.
export const orderFreshFirst = (items, seenIds, idsOf, random = Math.random) => {
  const lastSeenAt = new Map();
  (seenIds || []).forEach((id, at) => lastSeenAt.set(String(id), at));

  const unseen = [];
  const seen = [];
  items.forEach((item) => {
    let at = -1;
    for (const id of idsOf(item) || []) {
      const value = lastSeenAt.get(String(id));
      if (value !== undefined && value > at) at = value;
    }
    if (at < 0) unseen.push(item);
    else seen.push({ item, at });
  });

  const seenOldestFirst = shuffleList(seen, random).sort((a, b) => a.at - b.at);
  return [...shuffleList(unseen, random), ...seenOldestFirst.map((entry) => entry.item)];
};

// Moves the question to the "seen last" end and drops its older ids.
export const markSeen = (seenIds, id, olderIds = []) => {
  const key = String(id);
  const drop = new Set([key, ...olderIds.map((value) => String(value))]);
  const next = (seenIds || []).filter((value) => !drop.has(String(value)));
  next.push(key);
  return next.length > MAX_SEEN_IDS ? next.slice(next.length - MAX_SEEN_IDS) : next;
};
