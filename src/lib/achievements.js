// The achievement engine. Every achievement is read straight from the Stats
// Vault, so a badge can never be earned by hand: it is unlocked by the numbers
// the club imported. Which numbers count is a coach's decision per team — the
// club-wide defaults below are only the fallback for a team with no rules yet.
import { buildCareer, statEntries } from "./stats";

export const STAT_METRICS = {
  h: "career hits",
  rbi: "career runs batted in",
  sb: "career stolen bases",
  k: "career strikeouts",
  hr: "career home runs",
  po: "career putouts",
  avg: "batting average",
  era: "earned run average",
  ip: "innings pitched",
};

export const DEFAULT_RULES = [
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

// Kept for callers that only want the club-wide catalogue.
export const ACHIEVEMENTS = DEFAULT_RULES;

const isStatRule = (rule) => Boolean(rule.stat_key) && Number(rule.threshold) > 0;

const toStatRule = (rule) => ({
  key: rule.id || `${rule.stat_key}-${rule.threshold}`,
  label: rule.title,
  metric: rule.stat_key,
  threshold: Number(rule.threshold),
  scope: rule.scope || "career",
  badge: rule.badge || rule.title,
  cardType: rule.card_type || "milestone",
  category: rule.category || "statistic",
  cardRule: rule.card_rule || "approval",
  team: rule.team || "",
});

const toAwardRule = (rule) => ({
  key: rule.id || `award-${rule.title}`,
  label: rule.title,
  award: rule.title,
  badge: rule.badge || rule.title,
  cardType: rule.card_type || "milestone",
  category: rule.category || "award",
  cardRule: rule.card_rule || "approval",
  team: rule.team || "",
});

// Coach-defined rules for one team, falling back to club-wide rules, then to the
// defaults. A team that defines its own numbers never sees another team's.
export function resolveRules(records = [], team = "") {
  const active = records.filter((rule) => rule.active !== false);
  const mine = active.filter((rule) => rule.team && rule.team === team);
  const club = active.filter((rule) => !rule.team);
  // A team's own numbers lead, and club-wide honors (Team Captain, Gold Glove)
  // still apply to every team.
  const chosen = [...mine, ...club];
  const rules = chosen.map((rule) => (isStatRule(rule) ? toStatRule(rule) : toAwardRule(rule)));
  return rules.length ? rules : DEFAULT_RULES;
}

// The best single season for one metric, used by season-scoped rules.
function bestSeason(stats = [], metric) {
  return stats.reduce((best, stat) => {
    const match = statEntries(stat).find((entry) => entry.key === metric);
    return Math.max(best, match && match.numeric != null ? Number(match.numeric) : 0);
  }, 0);
}

export function achievementsFor(stats = [], options = {}) {
  const rules = Array.isArray(options.rules) && options.rules.length ? options.rules : DEFAULT_RULES;
  const awarded = new Set(
    (options.awarded || []).map((title) => String(title || "").toLowerCase().trim()).filter(Boolean)
  );
  const totals = new Map(buildCareer(stats).map((entry) => [entry.key, entry.value]));

  return rules.map((rule) => {
    if (rule.award) {
      const unlocked = awarded.has(String(rule.award).toLowerCase().trim());
      return {
        ...rule,
        value: unlocked ? 1 : 0,
        metricLabel: "recorded honor",
        unlocked,
        progress: unlocked ? 1 : 0,
      };
    }
    const value =
      rule.scope === "season"
        ? bestSeason(stats, rule.metric)
        : Number(totals.get(rule.metric) || 0);
    return {
      ...rule,
      value,
      metricLabel:
        (rule.scope === "season" ? "best season " : "") +
        (STAT_METRICS[rule.metric] || rule.metric),
      unlocked: value >= rule.threshold,
      progress: Math.min(1, value / rule.threshold),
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