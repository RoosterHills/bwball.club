// Statistical context. Every stored season carries its own organization, program,
// level, team and season, so a view only ever combines rows the viewer asked to
// combine. Career totals are a view built from the rows in scope, never the source.
import { seasonYear } from "./career";

export const EMPTY_SCOPE = { program: "", level: "", season: "", team: "" };

export const isScoped = (scope = EMPTY_SCOPE) =>
  Boolean(scope.program || scope.level || scope.season || scope.team);

export const programOf = (stat, sportName = () => "") =>
  stat?.program_name || sportName(stat?.sport) || "";

export const teamKeyOf = (stat) => stat?.team || stat?.team_name || "";

export const teamLabelOf = (stat, teamName = () => "") =>
  stat?.team_name || teamName(stat?.team) || "";

export const seasonOf = (stat) => stat?.season || stat?.season_year || "";

const sortSeasons = (a, b) => b.year - a.year || String(a.value).localeCompare(String(b.value));

// Everything a viewer can drill into, read from the rows themselves.
export function scopeOptions(stats = [], sportName = () => "", teamName = () => "") {
  const programs = new Map();
  const levels = new Map();
  const seasons = new Map();
  const teams = new Map();

  stats.forEach((stat) => {
    const program = programOf(stat, sportName);
    if (program) programs.set(program, program);

    if (stat.level) levels.set(stat.level, stat.level);

    const season = seasonOf(stat);
    if (season && !seasons.has(season)) {
      seasons.set(season, {
        value: season,
        year: Number(stat.season_year || seasonYear(season)) || 0,
      });
    }

    const key = teamKeyOf(stat);
    if (key && !teams.has(key)) {
      teams.set(key, { value: key, label: teamLabelOf(stat, teamName) });
    }
  });

  return {
    programs: [...programs.values()].sort(),
    levels: [...levels.values()].sort(),
    seasons: [...seasons.values()].sort(sortSeasons).map((entry) => entry.value),
    teams: [...teams.values()].sort((a, b) => a.label.localeCompare(b.label)),
  };
}

// Narrow rows to the chosen context. Nothing chosen means every row stays.
export function applyScope(stats = [], scope = EMPTY_SCOPE, sportName = () => "") {
  const { program, level, season, team } = scope || EMPTY_SCOPE;
  if (!program && !level && !season && !team) return stats;

  return stats.filter((stat) => {
    if (program && programOf(stat, sportName) !== program) return false;
    if (level && (stat.level || "") !== level) return false;
    if (season && seasonOf(stat) !== season) return false;
    if (team && teamKeyOf(stat) !== team) return false;
    return true;
  });
}

// A view opens on one level, never on a blend of every level: the level that
// played most recently, and the largest one when two levels share a season.
// Combining levels is always a deliberate pick.
export function defaultScopeFor(stats = []) {
  const byLevel = new Map();
  stats.forEach((stat) => {
    if (!stat.level) return;
    const year = Number(stat.season_year || seasonYear(stat.season)) || 0;
    const entry = byLevel.get(stat.level) || { level: stat.level, year: 0, count: 0 };
    entry.year = Math.max(entry.year, year);
    entry.count += 1;
    byLevel.set(stat.level, entry);
  });
  const best = [...byLevel.values()].sort((a, b) => b.year - a.year || b.count - a.count)[0];
  return { ...EMPTY_SCOPE, level: best?.level || "" };
}

export function scopeLabel(scope = EMPTY_SCOPE, options = {}) {
  const team = options.teamLabel || scope.team;
  const parts = [scope.level, scope.program, scope.season, team].filter(Boolean);
  return parts.length ? parts.join(" \u00b7 ") : "All statistics";
}