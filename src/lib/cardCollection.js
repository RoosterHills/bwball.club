// Card collection helpers: the shelf is filtered and summarised from the cards
// already loaded for one athlete, so the collection always matches the archive.
import { cardTypeFor } from "./cardTemplates";
import { seasonYear } from "./career";

export const cardYear = (card) => {
  const fromSeason = seasonYear(card.season);
  if (fromSeason) return fromSeason;
  const created = new Date(card.created_date || 0);
  return Number.isNaN(created.getTime()) || !created.getTime() ? "" : String(created.getFullYear());
};

export const cardTypeLabel = (card) => cardTypeFor(card.card_type).label;

export const cardBadges = (card) =>
  String(card.badges || "")
    .split(",")
    .map((badge) => badge.trim())
    .filter(Boolean);

const unique = (values) => [...new Set(values.filter(Boolean))];

export function collectionOptions(cards = []) {
  return {
    seasons: unique(cards.map((card) => card.season)).sort((a, b) => b.localeCompare(a)),
    teams: unique(cards.map((card) => card.team_name)).sort(),
    types: unique(cards.map((card) => card.card_type || "career")),
    themes: unique(cards.map((card) => card.theme || card.style || "bw_signature")),
    years: unique(cards.map(cardYear)).sort((a, b) => Number(b) - Number(a)),
    badges: unique(cards.flatMap(cardBadges)).sort(),
  };
}

export function filterCards(cards = [], filters = {}) {
  return cards.filter((card) => {
    if (filters.season && card.season !== filters.season) return false;
    if (filters.team && card.team_name !== filters.team) return false;
    if (filters.type && (card.card_type || "career") !== filters.type) return false;
    if (filters.theme && (card.theme || card.style || "bw_signature") !== filters.theme) return false;
    if (filters.year && cardYear(card) !== filters.year) return false;
    if (filters.badge && !cardBadges(card).includes(filters.badge)) return false;
    return true;
  });
}

// Oldest first: the shelf reads as a career, not as a file list.
export const inCareerOrder = (cards = []) =>
  [...cards].sort((a, b) => {
    const left = Number(cardYear(a)) || 0;
    const right = Number(cardYear(b)) || 0;
    if (left !== right) return left - right;
    return new Date(a.created_date || 0) - new Date(b.created_date || 0);
  });

export function collectionSummary(cards = []) {
  const years = unique(cards.map(cardYear)).map(Number).filter(Boolean).sort((a, b) => a - b);
  return {
    total: cards.length,
    seasons: unique(cards.map((card) => card.season)).length,
    badges: unique(cards.flatMap(cardBadges)).length,
    firstYear: years[0] ? String(years[0]) : "",
    latestYear: years.length ? String(years[years.length - 1]) : "",
  };
}