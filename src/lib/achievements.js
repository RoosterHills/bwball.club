// The achievement engine. Every achievement is read straight from the Stats
// Vault, so a badge can never be earned by hand: it is unlocked by the numbers
// the club imported. Each one carries the badge and card type it unlocks, which
// is what turns a milestone into a card opportunity.
import { buildCareer } from "./stats";

export const ACHIEVEMENTS = [
  { key: "hits_50", label: "50 Hit Club", metric: "h", threshold: 50, badge: "50 Hits Club", cardType: "milestone" },
  { key: "hits_100", label: "100 Hit Club", metric: "h", threshold: 100, badge: "100 Hits Club", cardType: "milestone" },
  { key: "hits_200", label: "200 Hit Club", metric: "h", threshold: 200, badge: "200 Hits Club", cardType: "milestone" },
  { key: "rbi_25", label: "25 RBI Club", metric: "rbi", threshold: 25, badge: "25 RBI Club", cardType: "milestone" },
  { key: "rbi_50", label: "50 RBI Club", metric: "rbi", threshold: 50, badge: "50 RBI Club", cardType: "milestone" },
  { key: "sb_25", label: "25 Steal Club", metric: "sb", threshold: 25, badge: "25 Steals Club", cardType: "milestone" },
  { key: "sb_50", label: "50 Steal Club", metric: "sb", threshold: 50, badge: "50 Steals Club", cardType: "milestone" },
  { key: "k_100", label: "100 Strikeout Club", metric: "k", threshold: 100, badge: "100 Strikeouts Club", cardType: "milestone" },
  { key: "hr_10", label: "10 Home Run Club", metric: "hr", threshold: 10, badge: "10 Home Run Club", cardType: "milestone" },
  { key: "outs_500", label: "500 Outs Club", metric: "po", threshold: 500, badge: "500 Outs Club", cardType: "milestone" },
];

const METRIC_LABEL = {
  h: "career hits",
  rbi: "career runs batted in",
  sb: "career stolen bases",
  k: "career strikeouts",
  hr: "career home runs",
  po: "career putouts",
};

export function achievementsFor(stats = []) {
  const totals = new Map(buildCareer(stats).map((entry) => [entry.key, entry.value]));
  return ACHIEVEMENTS.map((achievement) => {
    const value = Number(totals.get(achievement.metric) || 0);
    return {
      ...achievement,
      value,
      metricLabel: METRIC_LABEL[achievement.metric] || achievement.metric,
      unlocked: value >= achievement.threshold,
      progress: Math.min(1, value / achievement.threshold),
    };
  });
}

export const unlockedAchievements = (achievements = []) =>
  achievements.filter((achievement) => achievement.unlocked);

export const nextAchievement = (achievements = []) =>
  achievements
    .filter((achievement) => !achievement.unlocked && achievement.value > 0)
    .sort((a, b) => b.progress - a.progress)[0] || null;

// An achievement still waiting for its card. Once a card carries the badge the
// opportunity is closed, and the collection keeps every card ever generated.
export function cardOpportunities(cards = [], achievements = []) {
  const covered = new Set();
  cards.forEach((card) => {
    String(card.badges || "")
      .split(",")
      .map((badge) => badge.trim())
      .filter(Boolean)
      .forEach((badge) => covered.add(badge));
  });
  return unlockedAchievements(achievements).filter((achievement) => !covered.has(achievement.badge));
}