// The back of a card reads like a real baseball card: one row per season, one
// column per statistic the family chose, and a career line underneath. Nothing is
// stored on the card — the numbers come straight from the Stats Vault, so an
// administrator's correction flows through every card already on the shelf.
import { buildCareer, formatMetricValue, labelFor, shortFor, statEntries } from "./stats";
import { seasonYear } from "./career";

const parseJson = (value, fallback) => {
  if (!value) return fallback;
  try {
    const parsed = JSON.parse(value);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
};

const slotList = (card = {}) => {
  const slots = parseJson(card.stat_slots, []);
  return Array.isArray(slots) ? slots.filter((slot) => slot?.key) : [];
};

const availableKeys = (stats = []) => {
  const keys = new Set();
  stats.forEach((stat) => {
    statEntries(stat).forEach((entry) => {
      if (entry.numeric !== null && !Number.isNaN(entry.numeric)) keys.add(entry.key);
    });
  });
  return keys;
};

// The chosen statistics lead. A card made before slots existed falls back to the
// first four numbers the vault actually holds.
export function columnsFor(card = {}, stats = []) {
  const slots = slotList(card);
  const meta = new Map(slots.map((slot) => [slot.key, slot]));
  const available = availableKeys(stats);
  const chosen = [...new Set(slots.map((slot) => slot.key))].filter(
    (key) => !available.size || available.has(key)
  );
  const keys = chosen.length ? chosen : [...available].slice(0, 4);

  return keys.slice(0, 4).map((key) => ({
    key,
    short: meta.get(key)?.short || shortFor(key),
    label: meta.get(key)?.label || labelFor(key),
  }));
}

// One row per season and team, formatted exactly as the profile prints it.
export function seasonRows(stats = [], keys = []) {
  const groups = new Map();

  stats.forEach((stat) => {
    const year = stat.season_year || seasonYear(stat.season);
    const id = `${year}|${stat.season || ""}|${stat.team_name || stat.team || ""}`;
    const entry =
      groups.get(id) || {
        id,
        year,
        season: stat.season || "",
        team_name: stat.team_name || "",
        values: {},
      };

    statEntries(stat).forEach((item) => {
      if (!keys.includes(item.key)) return;
      if (item.numeric === null || Number.isNaN(item.numeric)) return;
      entry.values[item.key] = formatMetricValue(item);
    });

    groups.set(id, entry);
  });

  return [...groups.values()].sort(
    (a, b) =>
      (Number(a.year) || 0) - (Number(b.year) || 0) ||
      String(a.season).localeCompare(String(b.season))
  );
}

// Counting statistics add up, rate statistics are averaged — the same rule the
// profile, the record book and the leaderboards use.
export function careerValues(stats = [], keys = []) {
  const career = buildCareer(stats);
  const values = {};
  keys.forEach((key) => {
    const entry = career.find((row) => row.key === key);
    if (entry) values[key] = entry.formatted;
  });
  return values;
}

// A season is identified by its year and its label, e.g. "2026|Spring 2026".
export const seasonKey = (stat = {}) =>
  `${stat.season_year || seasonYear(stat.season) || ""}|${stat.season || ""}`;

// The card stores the seasons it prints as a JSON list of season keys.
// An empty list means every season in the vault.
export function parseSelected(value) {
  if (Array.isArray(value)) return value.map(String);
  const parsed = parseJson(value, []);
  return Array.isArray(parsed) ? parsed.map(String) : [];
}

// Every season the vault holds for this athlete, newest first. Career rows are
// totals, not seasons, so they are left out of the picker.
export function seasonOptionsFrom(stats = []) {
  const map = new Map();
  stats.forEach((stat) => {
    const label = String(stat.season || "").trim();
    if (!label || /career/i.test(label)) return;
    const key = seasonKey(stat);
    const entry =
      map.get(key) || {
        key,
        label,
        year: String(stat.season_year || seasonYear(label) || ""),
        teams: [],
      };
    const team = stat.team_name || "";
    if (team && !entry.teams.includes(team)) entry.teams.push(team);
    map.set(key, entry);
  });
  return [...map.values()].sort(
    (a, b) => (Number(b.year) || 0) - (Number(a.year) || 0) || b.label.localeCompare(a.label)
  );
}

// The rows a card prints. A saved season selection wins; otherwise a season card
// made before the picker locks to the season it was printed for; everything else
// prints the whole vault.
export function filterStatsForCard(card = {}, stats = []) {
  const keys = parseSelected(card?.selected_seasons);
  if (keys.length) return stats.filter((stat) => keys.includes(seasonKey(stat)));

  if (card?.card_type !== "season" || !card.season || !stats.length) return stats;
  const targetSeason = String(card.season || "").trim().toLowerCase();
  const targetYear = String(card.season_year || seasonYear(card.season) || "").trim();
  const matched = stats.filter((stat) => {
    const statSeason = String(stat.season || "").trim().toLowerCase();
    const statYear = String(stat.season_year || seasonYear(stat.season) || "").trim();
    if (targetSeason && statSeason && statSeason === targetSeason) return true;
    if (targetYear && statYear && statYear === targetYear) return true;
    return false;
  });
  return matched.length ? matched : stats;
}

// Archived cards whose vault rows have gone still print the numbers they were
// generated with.
export function slotValues(card = {}) {
  const values = {};
  slotList(card).forEach((slot) => {
    if (slot.key) values[slot.key] = slot.value || "";
  });
  return values;
}
