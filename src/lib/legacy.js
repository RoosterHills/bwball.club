import { fmtDate } from "./format";
import { formatStatLabel } from "./statDictionary";

export const splitLines = (text) =>
  String(text || "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

// "AVG: .342" → { label: "AVG", value: ".342" }; a bare line becomes the value.
export function statLines(metrics) {
  return splitLines(metrics).map((line) => {
    const at = line.indexOf(":");
    if (at === -1) return { label: "", value: line };
    return { label: line.slice(0, at).trim(), value: line.slice(at + 1).trim() };
  });
}

export const statLine = (metrics, count = 3) =>
  statLines(metrics)
    .slice(0, count)
    .map((s) =>
      s.label ? `${formatStatLabel(s.label, "short")} ${s.value}` : s.value
    )
    .join(" · ");

const yearOf = (entry) => {
  if (entry.date) {
    const year = new Date(entry.date).getFullYear();
    if (!Number.isNaN(year)) return year;
  }
  const fromSeason = String(entry.season || "").match(/\d{4}/);
  if (fromSeason) return Number(fromSeason[0]);
  const fromTitle = String(entry.title || "").match(/\b(19|20)\d{2}\b/);
  if (fromTitle) return Number(fromTitle[0]);
  return null;
};

// The timeline mixes entries the club recorded with entries derived from the
// player's own permanent record, so a profile reads as a story from day one.
export function buildTimeline(player, milestones = [], team = null) {
  const entries = [];

  milestones.forEach((m) => {
    entries.push({
      id: m.id,
      title: m.title,
      kind: m.kind || "milestone",
      date: m.milestone_date || "",
      season: m.season || "",
      description: m.description || "",
      stored: true,
    });
  });

  const since = player.first_season || (team?.together_since ? String(team.together_since) : "");
  if (since) {
    entries.push({
      id: "derived-joined",
      title: `Joined Big Walnut Ball Club`,
      kind: "joined",
      season: since,
      description: team ? `First season with the ${[team.age_group, team.name].filter(Boolean).join(" ")} program.` : "",
    });
  }

  splitLines(player.awards).forEach((line, i) => {
    entries.push({ id: `derived-award-${i}`, title: line, kind: "award", season: player.season || "" });
  });

  splitLines(player.achievements).forEach((line, i) => {
    entries.push({ id: `derived-achievement-${i}`, title: line, kind: "achievement", season: player.season || "" });
  });

  if (player.status === "alumni" || player.status === "graduated") {
    entries.push({
      id: "derived-alumni",
      title: "Moved into the club's alumni record",
      kind: "alumni",
      season: player.graduation_year || "",
      description: "Still part of the history of Big Walnut Ball Club.",
    });
  } else if (player.graduation_year) {
    entries.push({
      id: "derived-graduation",
      title: `Expected graduation ${player.graduation_year}`,
      kind: "graduation",
      season: player.graduation_year,
    });
  }

  return entries
    .map((entry) => ({ ...entry, year: yearOf(entry) }))
    .sort((a, b) => (b.year || 0) - (a.year || 0));
}

// Photos available to a player: everything already tagged to them, deduped by
// media id, plus their featured photo if it was set earlier.
// Card builder, recruiting page and gallery all read this one pool. Every tagged
// photo is a candidate; the ones a coach flagged as a card pick lead the list.
const SHOT_ORDER = { action: 0, portrait: 1, team: 2, celebration: 3, other: 4 };

export function playerPhotos(player, tags = [], media = []) {
  const seen = new Set();
  const photos = [];

  tags
    .filter((tag) => tag.status === "approved" && tag.image)
    .sort(
      (a, b) =>
        Number(b.card_candidate === true) - Number(a.card_candidate === true) ||
        (SHOT_ORDER[a.shot_type] ?? 4) - (SHOT_ORDER[b.shot_type] ?? 4)
    )
    .forEach((tag) => {
      const key = tag.media || tag.image;
      if (seen.has(key)) return;
      seen.add(key);
      const asset = media.find((m) => m.id === tag.media);
      photos.push({
        id: key,
        media: tag.media,
        image: tag.image,
        title: tag.media_title || asset?.title || "Club photo",
        tournament: tag.tournament || asset?.tournament || "",
        location: tag.location || asset?.location || "",
        event_name: tag.event_name || asset?.event_name || "",
        category: asset?.category || "",
        shot_type: tag.shot_type || "",
        card_candidate: Boolean(tag.card_candidate),
      });
    });

  if (player.photo) {
    photos.push({ id: "profile-photo", media: "", image: player.photo, title: "Profile photo", category: "" });
  }

  return photos;
}

export const milestoneDate = (entry) =>
  entry.date ? fmtDate(entry.date) : entry.season || "";