// Canonical statistic catalog. External exports use their own abbreviations, so
// every import is translated into these keys before anything is stored.
export const METRICS = [
  // Baseball — batting
  { key: "avg", label: "Batting Average", short: "AVG", sport: "baseball", aggregate: "avg", decimals: 3, aliases: ["avg", "ba", "batting average", "average"] },
  { key: "obp", label: "On Base Percentage", short: "OBP", sport: "baseball", aggregate: "avg", decimals: 3, aliases: ["obp", "on base percentage", "on base pct", "on base"] },
  { key: "slg", label: "Slugging", short: "SLG", sport: "baseball", aggregate: "avg", decimals: 3, aliases: ["slg", "slugging", "slugging percentage"] },
  { key: "ops", label: "OPS", short: "OPS", sport: "baseball", aggregate: "avg", decimals: 3, aliases: ["ops"] },
  { key: "ab", label: "At Bats", short: "AB", sport: "baseball", aggregate: "sum", decimals: 0, aliases: ["ab", "at bats", "at-bats", "plate appearances"] },
  { key: "h", label: "Hits", short: "H", sport: "baseball", aggregate: "sum", decimals: 0, aliases: ["h", "hits", "hit"] },
  { key: "r", label: "Runs", short: "R", sport: "baseball", aggregate: "sum", decimals: 0, aliases: ["r", "runs", "runs scored"] },
  { key: "rbi", label: "Runs Batted In", short: "RBI", sport: "baseball", aggregate: "sum", decimals: 0, aliases: ["rbi", "rbis", "runs batted in", "runs driven in"] },
  { key: "hr", label: "Home Runs", short: "HR", sport: "baseball", aggregate: "sum", decimals: 0, aliases: ["hr", "hrs", "home runs", "home run"] },
  { key: "sb", label: "Stolen Bases", short: "SB", sport: "baseball", aggregate: "sum", decimals: 0, aliases: ["sb", "sbs", "stolen bases", "steals"] },
  { key: "bb", label: "Walks", short: "BB", sport: "baseball", aggregate: "sum", decimals: 0, aliases: ["bb", "walks", "base on balls"] },
  { key: "so", label: "Strikeouts (Batting)", short: "SO", sport: "baseball", aggregate: "sum", decimals: 0, aliases: ["so", "k batting", "strikeouts batting", "batter strikeouts"] },
  // Baseball — pitching
  { key: "era", label: "Earned Run Average", short: "ERA", sport: "baseball", aggregate: "avg", decimals: 2, higherBetter: false, aliases: ["era", "earned run average"] },
  { key: "w", label: "Pitching Wins", short: "W", sport: "baseball", aggregate: "sum", decimals: 0, aliases: ["w", "wins", "pitching wins"] },
  { key: "l", label: "Pitching Losses", short: "L", sport: "baseball", aggregate: "sum", decimals: 0, higherBetter: false, aliases: ["l", "losses", "pitching losses"] },
  { key: "sv", label: "Saves", short: "SV", sport: "baseball", aggregate: "sum", decimals: 0, aliases: ["sv", "saves"] },
  { key: "ip", label: "Innings Pitched", short: "IP", sport: "baseball", aggregate: "sum", decimals: 1, aliases: ["ip", "innings pitched", "innings"] },
  { key: "k", label: "Pitching Strikeouts", short: "K", sport: "baseball", aggregate: "sum", decimals: 0, aliases: ["k", "so pitching", "strikeouts", "pitching strikeouts", "ks"] },
  { key: "whip", label: "WHIP", short: "WHIP", sport: "baseball", aggregate: "avg", decimals: 2, higherBetter: false, aliases: ["whip"] },
  // Baseball — fielding
  { key: "fpct", label: "Fielding Percentage", short: "FPCT", sport: "baseball", aggregate: "avg", decimals: 3, aliases: ["fpct", "fielding percentage", "fielding pct", "fld"] },
  { key: "a", label: "Assists", short: "A", sport: "baseball", aggregate: "sum", decimals: 0, aliases: ["a", "assists", "fielding assists"] },
  { key: "po", label: "Putouts", short: "PO", sport: "baseball", aggregate: "sum", decimals: 0, aliases: ["po", "putouts"] },
  { key: "e", label: "Errors", short: "E", sport: "baseball", aggregate: "sum", decimals: 0, higherBetter: false, aliases: ["e", "errors", "fielding errors"] },

  // Basketball
  { key: "ppg", label: "Points Per Game", short: "PPG", sport: "basketball", aggregate: "avg", decimals: 1, aliases: ["ppg", "points per game", "pts per game"] },
  { key: "rpg", label: "Rebounds Per Game", short: "RPG", sport: "basketball", aggregate: "avg", decimals: 1, aliases: ["rpg", "rebounds per game", "reb per game"] },
  { key: "apg", label: "Assists Per Game", short: "APG", sport: "basketball", aggregate: "avg", decimals: 1, aliases: ["apg", "assists per game", "ast per game"] },
  { key: "spg", label: "Steals Per Game", short: "SPG", sport: "basketball", aggregate: "avg", decimals: 1, aliases: ["spg", "steals per game", "stl per game"] },
  { key: "bpg", label: "Blocks Per Game", short: "BPG", sport: "basketball", aggregate: "avg", decimals: 1, aliases: ["bpg", "blocks per game", "blk per game"] },
  { key: "tpg", label: "Turnovers Per Game", short: "TPG", sport: "basketball", aggregate: "avg", decimals: 1, higherBetter: false, aliases: ["tpg", "turnovers per game", "tov per game"] },
  { key: "pts", label: "Points", short: "PTS", sport: "basketball", aggregate: "sum", decimals: 0, aliases: ["pts", "points", "total points"] },
  { key: "reb", label: "Rebounds", short: "REB", sport: "basketball", aggregate: "sum", decimals: 0, aliases: ["reb", "rebounds", "total rebounds"] },
  { key: "ast", label: "Assists", short: "AST", sport: "basketball", aggregate: "sum", decimals: 0, aliases: ["ast", "assists", "total assists"] },
  { key: "stl", label: "Steals", short: "STL", sport: "basketball", aggregate: "sum", decimals: 0, aliases: ["stl", "steals", "total steals"] },
  { key: "blk", label: "Blocks", short: "BLK", sport: "basketball", aggregate: "sum", decimals: 0, aliases: ["blk", "blocks", "total blocks"] },
  { key: "fg_pct", label: "Field Goal Percentage", short: "FG%", sport: "basketball", aggregate: "avg", decimals: 1, aliases: ["fg%", "fg pct", "fg", "field goal percentage"] },
  { key: "three_pct", label: "Three Point Percentage", short: "3P%", sport: "basketball", aggregate: "avg", decimals: 1, aliases: ["3p%", "3p pct", "3pt%", "three point percentage", "three pct"] },
  { key: "ft_pct", label: "Free Throw Percentage", short: "FT%", sport: "basketball", aggregate: "avg", decimals: 1, aliases: ["ft%", "ft pct", "ft", "free throw percentage"] },
  { key: "gp", label: "Games Played", short: "GP", sport: "basketball", aggregate: "sum", decimals: 0, aliases: ["gp", "games", "games played"] },
];

const normalizeToken = (text) =>
  String(text || "")
    .toLowerCase()
    .replace(/%/g, " pct ")
    .replace(/[^a-z0-9]+/g, "")
    .trim();

const ALIAS_INDEX = (() => {
  const index = {};
  METRICS.forEach((metric) => {
    [metric.short, metric.label, metric.key, ...(metric.aliases || [])].forEach((alias) => {
      const token = normalizeToken(alias);
      if (token && !index[token]) index[token] = metric;
    });
  });
  return index;
})();

export const metricFor = (text) => ALIAS_INDEX[normalizeToken(text)] || null;

export const METRIC_BY_KEY = Object.fromEntries(METRICS.map((m) => [m.key, m]));

export function metricsForSport(sportSlug) {
  const slug = String(sportSlug || "").toLowerCase();
  if (!slug) return METRICS;
  return METRICS.filter((m) => m.sport === slug || m.sport === "both");
}

export const metricLabel = (key) => METRIC_BY_KEY[key]?.label || key;

// "AVG: .342" → { key: "avg", label: "Batting Average", value: ".342" }
export function parseMetrics(text) {
  return String(text || "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const at = line.indexOf(":");
      const rawLabel = at === -1 ? "" : line.slice(0, at).trim();
      const value = at === -1 ? line : line.slice(at + 1).trim();
      const metric = metricFor(rawLabel);
      return {
        key: metric?.key || normalizeToken(rawLabel) || normalizeToken(value),
        label: metric?.label || rawLabel || value,
        short: metric?.short || rawLabel,
        value,
        numeric: Number(String(value).replace(/[^0-9.\-]/g, "")),
        metric,
      };
    });
}

export const numericValue = (value) => {
  const parsed = Number(String(value ?? "").replace(/[^0-9.\-]/g, ""));
  return Number.isNaN(parsed) ? null : parsed;
};

export function formatMetricValue(entry) {
  const { metric, value, numeric } = entry;
  if (!metric) return value;
  if (numeric === null || Number.isNaN(numeric)) return value;
  if (metric.decimals === 0) return String(Math.round(numeric));
  return numeric.toFixed(metric.decimals);
}

// Career line: counting stats add up, rate stats are averaged across seasons.
export function buildCareer(stats = []) {
  const buckets = {};
  stats.forEach((stat) => {
    parseMetrics(stat.metrics).forEach((entry) => {
      if (entry.numeric === null || Number.isNaN(entry.numeric)) return;
      const key = entry.key;
      if (!buckets[key]) {
        buckets[key] = { key, label: entry.label, metric: entry.metric, total: 0, seasons: 0 };
      }
      buckets[key].total += entry.numeric;
      buckets[key].seasons += 1;
    });
  });

  return Object.values(buckets)
    .map((bucket) => {
      const aggregate = bucket.metric?.aggregate || "sum";
      const value = aggregate === "avg" ? bucket.total / bucket.seasons : bucket.total;
      return {
        key: bucket.key,
        label: bucket.label,
        metric: bucket.metric,
        value,
        formatted: formatMetricValue({
          metric: bucket.metric,
          value: String(value),
          numeric: value,
        }),
      };
    })
    .sort((a, b) => (a.metric?.short || a.label).localeCompare(b.metric?.short || b.label));
}

// Team rank for every metric the player has, per season. Needs the whole team's
// season rows, so it compares like with like.
export function computeRanks(teamStats = [], playerId) {
  const bySeason = {};
  teamStats.forEach((stat) => {
    const key = stat.season || "";
    if (!bySeason[key]) bySeason[key] = [];
    bySeason[key].push(stat);
  });

  const result = {};
  Object.entries(bySeason).forEach(([season, rows]) => {
    const mine = rows.find((row) => row.player === playerId);
    if (!mine) return;
    const table = {};
    parseMetrics(mine.metrics).forEach((entry) => {
      const values = rows
        .map((row) => {
          const found = parseMetrics(row.metrics).find((x) => x.key === entry.key);
          return found ? { player: row.player, value: found.numeric } : null;
        })
        .filter((v) => v && v.value !== null && !Number.isNaN(v.value));
      if (values.length < 2) return;
      const lowerIsBetter = entry.metric?.higherBetter === false;
      values.sort((a, b) => (lowerIsBetter ? a.value - b.value : b.value - a.value));
      const rank = values.findIndex((v) => v.player === playerId) + 1;
      if (rank > 0) table[entry.key] = { rank, of: values.length };
    });
    result[season] = table;
  });
  return result;
}