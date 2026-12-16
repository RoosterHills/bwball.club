// Historical leaderboards. Career lines are rebuilt from every stored season,
// then ranked across the whole organization so records span seasons and teams.
import { getFriendlyStatLabel, getStatDef } from "./statDictionary";
import { buildCareer, categoryFor, METRIC_BY_KEY, shortFor, STAT_CATEGORIES } from "./stats";

const CATEGORY_ORDER = Object.fromEntries(STAT_CATEGORIES.map((entry, index) => [entry.key, index]));

export function buildLeaderboards(stats = [], limit = 10) {
  const byPlayer = new Map();

  stats.forEach((stat) => {
    const id = stat.player || stat.player_name;
    if (!id) return;
    const bucket = byPlayer.get(id) || { id, name: stat.player_name || "Player", seasons: [] };
    bucket.seasons.push(stat);
    if (stat.player_name) bucket.name = stat.player_name;
    byPlayer.set(id, bucket);
  });

  const boards = new Map();

  byPlayer.forEach((player) => {
    buildCareer(player.seasons).forEach((entry) => {
      if (!Number.isFinite(entry.value)) return;
      const category = entry.category || categoryFor(entry.key) || getStatDef(entry.key).category;
      const board = boards.get(entry.key) || {
        key: entry.key,
        label: getFriendlyStatLabel(entry.key, category),
        short: shortFor(entry.key, entry.metric?.short || entry.label, { category }),
        category,
        entries: [],
      };
      board.entries.push({
        player: player.id,
        name: player.name,
        value: entry.value,
        formatted: entry.formatted,
        seasons: player.seasons.length,
      });
      boards.set(entry.key, board);
    });
  });

  return Array.from(boards.values())
    .filter((board) => board.entries.length > 1)
    .map((board) => {
      const lowerIsBetter = METRIC_BY_KEY[board.key]?.higherBetter === false;
      const entries = [...board.entries]
        .sort((a, b) => (lowerIsBetter ? a.value - b.value : b.value - a.value))
        .slice(0, limit);
      return { ...board, entries, lowerIsBetter };
    })
    .sort((a, b) => {
      const order = (CATEGORY_ORDER[a.category] ?? 99) - (CATEGORY_ORDER[b.category] ?? 99);
      if (order) return order;
      return a.label.localeCompare(b.label);
    });
}

// Everything the Records tab needs to describe the archive.
export function vaultTotals(stats = []) {
  const players = new Set(stats.map((stat) => stat.player).filter(Boolean));
  const seasons = new Set(stats.map((stat) => stat.season).filter(Boolean));
  const fields = stats.reduce((total, stat) => {
    if (!stat.fields) return total;
    try {
      const parsed = JSON.parse(stat.fields);
      return total + (Array.isArray(parsed) ? parsed.length : 0);
    } catch {
      return total;
    }
  }, 0);
  return { players: players.size, seasons: seasons.size, records: stats.length, fields };
}