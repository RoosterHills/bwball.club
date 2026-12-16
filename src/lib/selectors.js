import { isUpcoming, daysAway } from "./format";

const usable = (events = []) =>
  (Array.isArray(events) ? events : []).filter(
    (e) => e && typeof e === "object" && (e.start_at || e.start)
  );

const byStart = (a, b) =>
  new Date(a.start_at || a.start || 0) - new Date(b.start_at || b.start || 0);

export function sortedEvents(events = []) {
  return [...usable(events)].sort(byStart);
}

export function upcomingEvents(events = []) {
  return sortedEvents(events).filter((e) => isUpcoming(e.start_at || e.start));
}

export function nextEventFor(events = [], teamId) {
  if (!teamId) return null;
  return upcomingEvents(events).find((e) => e.team === teamId) || null;
}

export function nextOfType(events = [], teamId, type) {
  if (!teamId) return null;
  return upcomingEvents(events).find((e) => e.team === teamId && e.type === type) || null;
}

export function eventsInWindow(events = [], days = 7) {
  return upcomingEvents(events).filter((e) => {
    const d = daysAway(e.start_at || e.start);
    return d !== null && d <= days;
  });
}

export function sponsorFor(team, sponsors = []) {
  if (!team?.sponsor) return null;
  return sponsors.find((s) => s.id === team.sponsor) || null;
}

// Sponsorship drives the team name: "ABC Heating & Cooling High School Eagles"
export function teamDisplayName(team, sponsors = []) {
  if (!team) return "";
  const sponsor = sponsorFor(team, sponsors);
  return [sponsor?.name, team.age_group, team.name].filter(Boolean).join(" ");
}

// Team hubs live at /high-school when a slug is set, and fall back to /teams/<id>.
export function teamPath(team) {
  if (!team) return "/";
  return team.slug ? `/${String(team.slug).replace(/^\/+/, "")}` : `/teams/${team.id}`;
}

export function teamShortName(team) {
  if (!team) return "";
  return [team.age_group, team.name].filter(Boolean).join(" ");
}

// Long-term continuity: "Season 4 together", "Building since 2025".
export function seasonsTogether(team) {
  const since = Number(team?.together_since);
  if (!since) return null;
  const season = new Date().getFullYear() - since + 1;
  if (season < 1) return null;
  return { season, since };
}

export function recordLine(team) {
  if (!team) return "";
  const w = Number(team.wins) || 0;
  const l = Number(team.losses) || 0;
  const t = Number(team.ties) || 0;
  if (!w && !l && !t) return "Record TBD";
  return t ? `${w}-${l}-${t}` : `${w}-${l}`;
}

export function winPct(team) {
  const w = Number(team?.wins) || 0;
  const l = Number(team?.losses) || 0;
  const t = Number(team?.ties) || 0;
  const games = w + l + t;
  if (!games) return null;
  return (w + t * 0.5) / games;
}

export function teamNameMap(teams = []) {
  return teams.reduce((acc, t) => {
    acc[t.id] = teamShortName(t);
    return acc;
  }, {});
}