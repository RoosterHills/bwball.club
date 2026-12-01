// The club activity feed. Events are derived from records the club already
// keeps, so the feed can never drift out of sync with the vault.
import { fmtDate } from "./format";
import { cardTypeFor } from "./cardTemplates";
import { achievementsFor } from "./achievements";

const timeOf = (value) => new Date(value || 0).getTime();

const clean = (values) => values.filter(Boolean).join(" · ");

export function buildActivity(
  { imports = [], milestones = [], tags = [], cards = [], players = [], teams = [] } = {},
  limit = 40
) {
  const teamName = (id) => teams.find((team) => team.id === id)?.name || "";
  const events = [];

  imports
    .filter((item) => item.status !== "failed")
    .forEach((item) => {
      events.push({
        id: `import-${item.id}`,
        kind: "import",
        title: `${item.label || item.detected_team || "Season"} imported`,
        detail: clean([
          item.rows_added ? `${item.rows_added} players` : null,
          item.rows_updated ? `${item.rows_updated} updated` : null,
          item.detected_season || item.season || null,
        ]),
        to: "/vault",
        date: item.created_date,
      });
    });

  milestones.forEach((item) => {
    events.push({
      id: `milestone-${item.id}`,
      kind: "milestone",
      title: item.title,
      detail: clean([item.player_name, item.season || teamName(item.team)]),
      player: item.player,
      player_name: item.player_name,
      date: item.milestone_date || item.created_date,
    });
  });

  tags
    .filter((tag) => tag.status === "approved")
    .forEach((tag) => {
      events.push({
        id: `photo-${tag.id}`,
        kind: "photo",
        title: `New photo: ${tag.media_title || "club photo"}`,
        detail: clean([tag.player_name, tag.event_name || tag.tournament]),
        player: tag.player,
        player_name: tag.player_name,
        to: "/gallery",
        date: tag.created_date,
      });
    });

  cards.forEach((card) => {
    events.push({
      id: `card-${card.id}`,
      kind: "card",
      title: `${card.player_name || "An athlete"} generated a new ${cardTypeFor(card.card_type).label}`,
      detail: clean([card.team_name, card.season]),
      player: card.player,
      player_name: card.player_name,
      date: card.updated_date || card.created_date,
    });
  });

  players
    .filter((player) => String(player.bio || "").trim())
    .forEach((player) => {
      events.push({
        id: `profile-${player.id}`,
        kind: "profile",
        title: `${player.name} updated their profile`,
        detail: clean([player.school, player.graduation_year ? `Class of ${player.graduation_year}` : null]),
        player: player.id,
        player_name: player.name,
        date: player.updated_date || player.created_date,
      });
    });

  return events
    .filter((event) => timeOf(event.date) > 0)
    .sort((a, b) => timeOf(b.date) - timeOf(a.date))
    .slice(0, limit)
    .map((event) => ({ ...event, when: fmtDate(event.date) }));
}

// One athlete's own activity, from the records already loaded for the profile.
export function playerActivity({ tags = [], milestones = [], cards = [], player = null, stats = [] } = {}, limit = 12) {
  const events = [];

  milestones.forEach((item) => {
    events.push({
      id: `milestone-${item.id}`,
      kind: item.kind || "milestone",
      title: item.title,
      detail: item.description || item.season || "",
      date: item.milestone_date || item.created_date,
    });
  });

  tags
    .filter((tag) => tag.status === "approved")
    .forEach((tag) => {
      events.push({
        id: `photo-${tag.id}`,
        kind: "photo",
        title: `Photo added: ${tag.media_title || "club photo"}`,
        detail: tag.event_name || tag.tournament || "",
        date: tag.created_date,
      });
    });

  cards.forEach((card) => {
    events.push({
      id: `card-${card.id}`,
      kind: "card",
      title: `${cardTypeFor(card.card_type).label} generated`,
      detail: [card.team_name, card.season].filter(Boolean).join(" · "),
      date: card.created_date,
    });
  });

  // The biggest club this athlete has entered, dated by the latest vault update.
  const newestStat = stats
    .map((stat) => stat.updated_date || stat.created_date)
    .filter(Boolean)
    .sort()
    .pop();
  const biggest = achievementsFor(stats)
    .filter((achievement) => achievement.unlocked)
    .sort((a, b) => b.threshold - a.threshold)[0];
  if (newestStat && biggest) {
    events.push({
      id: `achievement-${biggest.key}`,
      kind: "achievement",
      title: `${player?.name || "This athlete"} entered the ${biggest.label}`,
      detail: `${Math.round(biggest.value)} ${biggest.metricLabel}`,
      date: newestStat,
    });
  }

  if (player?.bio) {
    events.push({
      id: "profile",
      kind: "profile",
      title: "Profile updated",
      detail: player.school || "",
      date: player.updated_date,
    });
  }

  return events
    .filter((event) => timeOf(event.date) > 0)
    .sort((a, b) => timeOf(b.date) - timeOf(a.date))
    .slice(0, limit)
    .map((event) => ({ ...event, when: fmtDate(event.date) }));
}

export const ACTIVITY_LABEL = {
  import: "Import",
  milestone: "Milestone",
  photo: "Photo",
  card: "Card",
  profile: "Profile",
  championship: "Championship",
  award: "Award",
  achievement: "Achievement",
  joined: "Joined",
  graduation: "Graduation",
  alumni: "Alumni",
  season: "Season",
  tournament: "Tournament",
};