// Dynamic stat slots. Nothing about a card's four numbers is hardcoded: the slots
// are chosen from whatever the Stats Vault holds for that athlete, with the
// player's own favorite statistics leading and position driving the suggestion.
import { labelFor, parseMetrics, shortFor } from "./stats";

const POSITION_SETS = [
  { test: /pitch|\bsp\b|\brp\b|\bp\b/i, label: "Pitcher", keys: ["era", "whip", "k", "ip"] },
  { test: /catch|\bc\b/i, label: "Catcher", keys: ["fpct", "a", "po", "rbi"] },
  { test: /first|\b1b\b/i, label: "First base", keys: ["avg", "ops", "rbi", "fpct"] },
  { test: /second|\b2b\b|\bss\b|short|middle/i, label: "Middle infield", keys: ["avg", "ops", "sb", "fpct"] },
  { test: /third|\b3b\b/i, label: "Third base", keys: ["avg", "rbi", "ops", "fpct"] },
  { test: /outfield|\bof\b|\blf\b|\bcf\b|\brf\b/i, label: "Outfield", keys: ["avg", "ops", "sb", "r"] },
  { test: /guard|\bwing\b|forward|center/i, label: "Guard", keys: ["ppg", "ast", "fg_pct", "three_pct"] },
];

export const positionKeys = (positions = "") => {
  const text = String(positions || "");
  const keys = [];
  POSITION_SETS.forEach((set) => {
    if (set.test.test(text)) keys.push(...set.keys);
  });
  return keys;
};

const TYPE_KEYS_BASEBALL = {
  career: ["avg", "ops", "rbi", "sb"],
  season: ["avg", "ops", "rbi", "sb"],
  recruiting: ["avg", "ops", "exitVelo", "sb"],
  milestone: ["avg", "ops", "rbi", "sb"],
  record_holder: ["avg", "h", "rbi", "hr"],
  all_star: ["avg", "ops", "rbi", "k"],
  championship: ["avg", "ops", "era", "k"],
  senior_night: ["avg", "ops", "rbi", "sb"],
  alumni: ["avg", "ops", "rbi", "sb"],
};

const TYPE_KEYS_BASKETBALL = {
  career: ["ppg", "rpg", "ast", "fg_pct"],
  season: ["ppg", "rpg", "ast", "fg_pct"],
  recruiting: ["ppg", "fg_pct", "three_pct", "ast"],
  milestone: ["pts", "ppg", "ast", "reb"],
  record_holder: ["pts", "ppg", "three_pct", "ast"],
  all_star: ["ppg", "rpg", "ast", "stl"],
  championship: ["ppg", "rpg", "ast", "fg_pct"],
  senior_night: ["ppg", "rpg", "ast", "fg_pct"],
  alumni: ["ppg", "rpg", "ast", "fg_pct"],
};

const isBasketball = (positions = "", sport = "") =>
  /basketball|hoops/i.test(String(sport || "")) ||
  /guard|\bwing\b|forward|center|\bpg\b|\bsg\b|\bsf\b|\bpf\b/i.test(String(positions || ""));

// Favorites first, then the position's numbers, then the card type's, then
// whatever else the vault actually holds.
export function recommendStatKeys(
  career = [],
  { positions = "", cardType = "career", favorites = [], sport = "" } = {}
) {
  const available = new Set(career.map((entry) => entry.key));
  const typeTable = isBasketball(positions, sport) ? TYPE_KEYS_BASKETBALL : TYPE_KEYS_BASEBALL;
  const wanted = [...favorites, ...positionKeys(positions), ...(typeTable[cardType] || [])];
  const picked = [];
  wanted.forEach((key) => {
    if (picked.length >= 4 || picked.includes(key) || !available.has(key)) return;
    picked.push(key);
  });
  career.forEach((entry) => {
    if (picked.length >= 4 || picked.includes(entry.key) || !entry.metric) return;
    picked.push(entry.key);
  });
  return picked.slice(0, 4);
}

export const slotFor = (career = [], key) => {
  const entry = career.find((item) => item.key === key);
  if (!entry) return null;
  return {
    key,
    short: entry.metric?.short || shortFor(key, entry.label),
    label: entry.label || labelFor(key),
    value: entry.formatted,
  };
};

export const slotsFromKeys = (career = [], keys = []) =>
  keys.map((key) => slotFor(career, key)).filter(Boolean).slice(0, 4);

// A card prints four slots; cards made before slots existed print their stat line.
export function statSlotsFor(card = {}) {
  if (card.stat_slots) {
    try {
      const parsed = JSON.parse(card.stat_slots);
      if (Array.isArray(parsed) && parsed.length) return parsed.slice(0, 4);
    } catch {
      // fall through to the plain stat line
    }
  }
  return parseMetrics(card.stats_snapshot)
    .slice(0, 4)
    .map((entry) => ({
      key: entry.key,
      short: entry.short || entry.label,
      label: entry.label,
      value: entry.value,
    }));
}

// Position abbreviations for the jersey shield: "Shortstop" -> "SS", "Point guard" -> "G".
const POSITION_ABBR = [
  [/pitch/i, "P"],
  [/catch/i, "C"],
  [/first/i, "1B"],
  [/second/i, "2B"],
  [/third/i, "3B"],
  [/short/i, "SS"],
  [/outfield|\bof\b/i, "OF"],
  [/guard/i, "G"],
  [/forward/i, "F"],
  [/center/i, "CTR"],
];

export const positionAbbr = (positions = "") => {
  const first = String(positions || "").split(/[,/;|]/)[0].trim();
  if (!first) return "";
  if (/^[A-Za-z0-9]{1,3}$/.test(first)) return first.toUpperCase();
  const hit = POSITION_ABBR.find(([test]) => test.test(first));
  return hit ? hit[1] : first.slice(0, 3).toUpperCase();
};

export const badgeList = (value) =>
  String(value || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 3);