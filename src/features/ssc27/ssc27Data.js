// AP SSC 2027 hub: subjects, the student's goal, and which PDF in a subject list is which.
// No React, so `node src/features/ssc27/ssc27Data.check.mjs` can test it.
// Lists are the same Api files the old "IMP QUES" screens read: { results: [{ title, url }] }.

export const API = "https://siddiq3.github.io/Api";

// color: the subject's chip colour (same family as the papers grid); lang: a language paper.
// em/tm: English-medium and Telugu-medium lists (the StudyGarage PDFs are in both; papers differ).
export const SUBJECTS = [
  { key: "telugu", color: "#C4481A", lang: true, en: "Telugu", te: "తెలుగు", icon: "language", lists: { em: "10thimptel" } },
  { key: "hindi", color: "#8C2F4B", lang: true, en: "Hindi", te: "హిందీ", icon: "chatbubbles", lists: { em: "10thimphin" } },
  { key: "english", color: "#2B6A8F", lang: true, en: "English", te: "ఇంగ్లీష్", icon: "book", lists: { em: "10thimpeng" } },
  { key: "maths", color: "#14342A", lang: false, en: "Maths", te: "గణితం", icon: "calculator", lists: { em: "10thimpme", tm: "10thimpmt" } },
  { key: "physics", color: "#0F6E78", lang: false, en: "Physical Science", te: "భౌతిక శాస్త్రం", icon: "flask", lists: { em: "10thimppe", tm: "10thimppt" } },
  { key: "biology", color: "#17694F", lang: false, en: "Biology", te: "జీవ శాస్త్రం", icon: "leaf", lists: { em: "10thimpne", tm: "10thmpnt" } },
  { key: "social", color: "#9A6A12", lang: false, en: "Social Studies", te: "సాంఘిక శాస్త్రం", icon: "earth", lists: { em: "10thimpse", tm: "10impst" } },
];

export const GOALS = ["pass", "good", "top"];
// The PDFs a goal starts with, in order.
const START = { pass: ["cd"], good: ["rs", "ab"], top: ["ab", "main"] };
const OURS = ["main", "rev", "cd", "rs", "ab"];

// Which StudyGarage PDF an item is, from its file name; anything else is official or more.
export function kindOf(item) {
  const url = item?.url || "";
  if (/\/ssc27\/SSC27-/.test(url)) {
    if (/-(Question|Chapter)-wise-/.test(url)) return "main";
    if (/-CD-Grade-/.test(url)) return "cd";
    if (/-Rising-Star-/.test(url)) return "rs";
    if (/-AB-Grade-/.test(url)) return "ab";
    return "rev"; // Quick Revision; Telugu lesson summaries, Ramayanam, vocabulary
  }
  return /official|model paper|question bank|bse/i.test(item?.title || "") ? "official" : "more";
}

// "Maths – Rising Star (Level-1) · easy questions, start here (StudyGarage) · English medium" -> the part
// after the subject, without the brand and medium tails.
export const shortTitle = (title = "") =>
  title.replace(/^[^–]*–\s*/, "").replace(/^2027\s+/, "").replace(/\s*\(StudyGarage\)/, "").replace(/\s*·\s*English medium$/, "").trim();

// Content added later, without an app update (see Api/ssc27/home.json "_help"): any list item may carry
// section (its own heading, shown first), te (Telugu title), new: true (a "New" badge until removed) or
// added (the badge for 7 days from that date),
// from / until (shown only between these dates, YYYY-MM-DD).
export const HOME_URL = `${API}/ssc27/home.json`;
const ymd = (d) => String(d || "").slice(0, 10);
export const isLive = (item, today) =>
  !!(item?.url || item?.route || item?.tile) && (!item.from || ymd(item.from) <= today) && (!item.until || today <= ymd(item.until));
export const isNew = (item, today) => {
  if (item?.new === true) return true;
  const age = Date.parse(today) - Date.parse(ymd(item?.added));
  return age >= 0 && age < 7 * 864e5;
};
export const titleOf = (item, lang) => (lang === "te" && item?.te) || item?.title || "";

// Items grouped by their section, in the order the sections first appear; items without one go under "".
export function sectionsOf(items = []) {
  const map = new Map();
  for (const item of items) {
    const name = item.section || "";
    if (!map.has(name)) map.set(name, []);
    map.get(name).push(item);
  }
  return [...map].map(([name, list]) => ({ name, items: list }));
}

export function groupList(items = [], goal, today = null) {
  const live = items.filter((i) => i?.url && (!today || isLive(i, today)));
  const sections = sectionsOf(live.filter((i) => i.section));
  const tagged = live.filter((i) => !i.section).map((item) => ({ ...item, kind: kindOf(item) }));
  const ours = OURS.flatMap((k) => tagged.filter((i) => i.kind === k));
  const start = goal ? (START[goal] || []).flatMap((k) => ours.filter((i) => i.kind === k)) : [];
  return {
    sections,
    start,
    ours: ours.filter((i) => !start.includes(i)),
    official: tagged.filter((i) => i.kind === "official"),
    more: tagged.filter((i) => i.kind === "more"),
  };
}

export const TEXT = {
  en: {
    hubTitle: "AP SSC 2027 subjects",
    hubSub: "Answers, revision and grade-wise PDFs for every subject",
    subjectSub: "AP SSC 2027 · questions with answers",
    yourGoal: "Your goal",
    change: "Change",
    goalAsk: "What is your goal?",
    goalHint: "We show the right PDF first in every subject.",
    pass: "Pass",
    passHint: "C/D grade",
    good: "Good marks",
    goodHint: "60–80%",
    top: "A1 / A2",
    topHint: "Top score",
    startHere: "Start here",
    startPass: "Learn these easy, must-know questions first. They are enough to pass.",
    startGood: "Finish Rising Star (easy questions) first, then Shining Star (harder questions).",
    startTop: "Master the hard questions, then revise every question.",
    ours: "More PDFs for this subject",
    official: "Official papers (BSE AP)",
    more: "More materials",
    medium: "Medium",
    em: "English medium",
    tm: "Telugu medium",
    loading: "Loading…",
    error: "Could not load. Check your internet and try again.",
    retry: "Try again",
    main: "Questions & Answers",
    mainHint: "Every question with answers (Level-1 + Level-2)",
    rev: "Quick Revision",
    revHint: "Key points for the last days before the exam",
    cd: "C/D Grade Pass Material",
    cdHint: "Only the easy, must-know questions",
    rs: "Rising Star (Level-1)",
    rsHint: "All the easy questions. Start here",
    ab: "Shining Star (Level-2)",
    abHint: "All the harder questions, for A/B grade",
    new: "New",
    books: "10th class textbooks",
    booksHint: "All 7 subjects · English & Telugu medium",
    empty: "Nothing here yet. Check again soon.",
  },
  te: {
    hubTitle: "AP SSC 2027 సబ్జెక్టులు",
    hubSub: "ప్రతి సబ్జెక్టుకు జవాబులు, పునశ్చరణ, గ్రేడ్ వారీ PDFలు",
    subjectSub: "AP SSC 2027 · జవాబులతో ప్రశ్నలు",
    yourGoal: "మీ లక్ష్యం",
    change: "మార్చండి",
    goalAsk: "మీ లక్ష్యం ఏమిటి?",
    goalHint: "ప్రతి సబ్జెక్టులో మీకు సరిపోయే PDF ముందుగా చూపిస్తాం.",
    pass: "పాస్",
    passHint: "C/D గ్రేడ్",
    good: "మంచి మార్కులు",
    goodHint: "60–80%",
    top: "A1 / A2",
    topHint: "టాప్ స్కోర్",
    startHere: "ఇక్కడ మొదలుపెట్టండి",
    startPass: "ముందు ఈ సులభమైన, తప్పక రావలసిన ప్రశ్నలు నేర్చుకోండి. పాస్ అవ్వడానికి ఇవి చాలు.",
    startGood: "ముందు Rising Star (సులభమైన ప్రశ్నలు), తర్వాత Shining Star (కఠినమైన ప్రశ్నలు) పూర్తి చేయండి.",
    startTop: "కఠినమైన ప్రశ్నలపై పట్టు సాధించి, తర్వాత అన్ని ప్రశ్నలు పునశ్చరణ చేయండి.",
    ours: "ఈ సబ్జెక్టులో మరిన్ని PDFలు",
    official: "అధికారిక పేపర్లు (BSE AP)",
    more: "మరిన్ని మెటీరియల్స్",
    medium: "మీడియం",
    em: "ఇంగ్లీష్ మీడియం",
    tm: "తెలుగు మీడియం",
    loading: "లోడ్ అవుతోంది…",
    error: "లోడ్ కాలేదు. ఇంటర్నెట్ చూసి మళ్ళీ ప్రయత్నించండి.",
    retry: "మళ్ళీ ప్రయత్నించండి",
    main: "ప్రశ్నలు & జవాబులు",
    mainHint: "అన్ని ప్రశ్నలు జవాబులతో (Level-1 + Level-2)",
    rev: "త్వరిత పునశ్చరణ",
    revHint: "పరీక్షకు ముందు చివరి రోజుల్లో ముఖ్య అంశాలు",
    cd: "C/D Grade Pass Material",
    cdHint: "సులభమైన, తప్పక రావలసిన ప్రశ్నలు మాత్రమే",
    rs: "Rising Star (Level-1)",
    rsHint: "అన్ని సులభమైన ప్రశ్నలు. ఇక్కడ మొదలుపెట్టండి",
    ab: "Shining Star (Level-2)",
    abHint: "కఠినమైన ప్రశ్నలు, A/B గ్రేడ్ కోసం",
    new: "కొత్తది",
    books: "10వ తరగతి పాఠ్యపుస్తకాలు",
    booksHint: "అన్ని 7 సబ్జెక్టులు · ఇంగ్లీష్ & తెలుగు మీడియం",
    empty: "ఇక్కడ ఇంకా ఏమీ లేదు. త్వరలో మళ్ళీ చూడండి.",
  },
};

export const textFor = (lang) => (key) => (TEXT[lang === "te" ? "te" : "en"][key] ?? TEXT.en[key] ?? key);
