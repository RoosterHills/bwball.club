import { metricFor, METRIC_BY_KEY, metricsForSport } from "./stats";

export const SPECIAL_TARGETS = [
  { value: "ignore", label: "Don't import" },
  { value: "player", label: "Player name" },
  { value: "season", label: "Season" },
  { value: "jersey", label: "Jersey number" },
  { value: "games", label: "Games played" },
];

export const mappingOptions = (sportSlug) => [
  ...SPECIAL_TARGETS,
  ...metricsForSport(sportSlug).map((metric) => ({
    value: metric.key,
    label: `${metric.label} (${metric.short})`,
  })),
];

const PLAYER_HEADERS = ["player", "player name", "name", "athlete", "full name", "player full name"];
const SEASON_HEADERS = ["season", "year", "season name"];
const JERSEY_HEADERS = ["jersey", "number", "#", "jersey number", "uniform number"];

const token = (text) =>
  String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "")
    .trim();

// "Smith, Luke" and "Luke Smith" resolve to the same key.
export function normalizeName(name) {
  const cleaned = String(name || "")
    .toLowerCase()
    .replace(/[^a-z0-9,\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return "";
  if (cleaned.includes(",")) {
    const [last, ...rest] = cleaned.split(",");
    const first = rest.join(" ").trim();
    return `${first} ${last.trim()}`.trim();
  }
  return cleaned;
}

export function suggestMapping(headers = []) {
  const mapping = {};
  let playerTaken = false;
  let seasonTaken = false;
  let jerseyTaken = false;

  headers.forEach((header) => {
    const key = token(header);
    if (!playerTaken && PLAYER_HEADERS.some((alias) => token(alias) === key)) {
      mapping[header] = "player";
      playerTaken = true;
      return;
    }
    if (!seasonTaken && SEASON_HEADERS.some((alias) => token(alias) === key)) {
      mapping[header] = "season";
      seasonTaken = true;
      return;
    }
    if (!jerseyTaken && JERSEY_HEADERS.some((alias) => token(alias) === key)) {
      mapping[header] = "jersey";
      jerseyTaken = true;
      return;
    }
    const metric = metricFor(header);
    mapping[header] = metric ? metric.key : "ignore";
  });

  return mapping;
}

export function matchPlayer(name, players = []) {
  const key = normalizeName(name);
  if (!key) return { status: "missing", candidates: [] };
  const exact = players.filter((player) => normalizeName(player.name) === key);
  if (exact.length === 1) return { status: "matched", player: exact[0], candidates: exact };
  if (exact.length > 1) return { status: "ambiguous", candidates: exact };
  const partial = players.filter((player) => {
    const candidate = normalizeName(player.name);
    return candidate.includes(key) || key.includes(candidate);
  });
  if (partial.length === 1) return { status: "matched", player: partial[0], candidates: partial };
  if (partial.length > 1) return { status: "ambiguous", candidates: partial };
  return { status: "missing", candidates: [] };
}

const columnFor = (mapping, target) =>
  Object.keys(mapping).find((header) => mapping[header] === target) || null;

export function metricsFromRow(row, mapping) {
  const lines = [];
  Object.entries(mapping).forEach(([header, target]) => {
    if (["ignore", "player", "season", "jersey", "games"].includes(target)) return;
    const value = String(row[header] ?? "").trim();
    if (!value || value === "-" || value === "—") return;
    const metric = METRIC_BY_KEY[target];
    if (!metric) return;
    lines.push(`${metric.short}: ${value}`);
  });
  return lines.join("\n");
}

export function buildPreviewRows({ rows = [], mapping = {}, players = [], seasonLabel = "" }) {
  const nameColumn = columnFor(mapping, "player");
  const seasonColumn = columnFor(mapping, "season");
  const jerseyColumn = columnFor(mapping, "jersey");
  const gamesColumn = columnFor(mapping, "games");

  return rows.map((row, index) => {
    const name = nameColumn ? String(row[nameColumn] || "").trim() : "";
    const match = matchPlayer(name, players);
    const gamesValue = gamesColumn ? Number(String(row[gamesColumn] || "").replace(/[^0-9.]/g, "")) : 0;
    return {
      index,
      name,
      season: (seasonColumn && String(row[seasonColumn] || "").trim()) || seasonLabel,
      jersey: jerseyColumn ? String(row[jerseyColumn] || "").trim() : "",
      games: Number.isNaN(gamesValue) ? 0 : gamesValue,
      metrics: metricsFromRow(row, mapping),
      status: match.status,
      player: match.player || null,
      candidates: match.candidates || [],
      skipped: match.status === "missing",
    };
  });
}