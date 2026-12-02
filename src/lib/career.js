// Season history pulled straight from vaulted records. Each stat row carries the
// team name and year it was imported with, so a player's timeline stays accurate
// even after a team is renamed or rebranded.
export const seasonYear = (season) => {
  const text = String(season || "");
  const full = text.match(/\b(19|20)\d{2}\b/);
  if (full) return full[0];
  // "Summer 26" is the same season as "Summer 2026".
  const short = text.match(/\b(2\d|3\d)\b/);
  return short ? `20${short[1]}` : "";
};

// A season is a labeled season ("Spring 2026"), never a calendar year. Each
// label counts once, however many stat rows it produced.
export function seasonsPlayed(stats = [], seasonsField = "") {
  const labels = new Set(
    stats
      .map((stat) => String(stat.season || "").trim().toLowerCase())
      .filter(Boolean)
  );
  if (!labels.size) {
    String(seasonsField || "")
      .split(",")
      .map((label) => label.trim().toLowerCase())
      .filter(Boolean)
      .forEach((label) => labels.add(label));
  }
  return labels.size;
}

export function careerTimeline(stats = [], teamName = () => "") {
  const bySeason = new Map();

  stats.forEach((stat) => {
    const key = `${stat.season || ""}|${stat.team_name || stat.team || ""}`;
    const entry = bySeason.get(key) || {
      id: key,
      season: stat.season || "",
      year: stat.season_year || seasonYear(stat.season),
      teamName: stat.team_name || teamName(stat.team) || "",
      level: stat.level || "",
      games: 0,
      source: stat.source || "",
    };
    entry.games = Math.max(entry.games, Number(stat.games) || 0);
    bySeason.set(key, entry);
  });

  return Array.from(bySeason.values()).sort((a, b) => {
    const left = Number(a.year) || 0;
    const right = Number(b.year) || 0;
    if (left !== right) return left - right;
    return String(a.season).localeCompare(String(b.season));
  });
}