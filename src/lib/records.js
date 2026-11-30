// Public record book: the best single season any athlete has put together,
// metric by metric. Everything is read from stored seasons, never recalculated
// away from the vault.
import { formatMetricValue, statEntries } from "./stats";

export function singleSeasonRecords(stats = [], limit = 5) {
  const buckets = new Map();

  stats.forEach((stat) => {
    statEntries(stat).forEach((entry) => {
      if (entry.numeric === null || Number.isNaN(entry.numeric) || entry.numeric === 0) return;
      const bucket = buckets.get(entry.key) || {
        key: entry.key,
        label: entry.label,
        category: entry.category || "other",
        lowerIsBetter: entry.metric?.higherBetter === false,
        rows: [],
      };
      bucket.rows.push({
        player: stat.player || "",
        name: stat.player_name || "Player",
        value: entry.numeric,
        formatted: formatMetricValue(entry),
        season: stat.season || stat.season_year || "",
        team: stat.team_name || "",
      });
      buckets.set(entry.key, bucket);
    });
  });

  return Array.from(buckets.values())
    .map((bucket) => ({
      ...bucket,
      rows: [...bucket.rows]
        .sort((a, b) => (bucket.lowerIsBetter ? a.value - b.value : b.value - a.value))
        .slice(0, limit),
    }))
    .sort((a, b) => a.label.localeCompare(b.label));
}