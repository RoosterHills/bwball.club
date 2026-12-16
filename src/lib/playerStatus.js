// An athlete is never deleted. Coaches move them through four program statuses,
// and every roster reads the status from here.
//
// active   — current roster
// alumni   — graduated or moved up, kept in program history
// retired  — stepped away from playing, kept in history
// inactive — off the active roster; stats, photos, and cards stay
//
// Older rows may still say archived, graduated, or withdrawn. Archived is the
// same bucket as inactive so nobody disappears from the lifecycle list.

export const STAGES = [
  {
    key: "active",
    label: "Active",
    blurb: "Current rosters, leaderboards and card builder first.",
  },
  {
    key: "retired",
    label: "Retired",
    blurb: "Stepped away from playing. Stats, photos and cards are kept.",
  },
  {
    key: "alumni",
    label: "Alumni",
    blurb: "Graduated or moved up. A permanent part of the record.",
  },
];

export const LIFECYCLE_OPTIONS = [
  { key: "active", label: "Active", detail: "Active Roster" },
  { key: "alumni", label: "Alumni", detail: "Graduated or moved up" },
  { key: "retired", label: "Retired", detail: "Stepped away from playing" },
  { key: "inactive", label: "Inactive", detail: "Inactive / Archived" },
];

export const LIFECYCLE_FILTERS = [
  { key: "all", label: "All Statuses" },
  { key: "active", label: "Active" },
  { key: "alumni", label: "Alumni" },
  { key: "retired", label: "Retired" },
  { key: "inactive", label: "Inactive / Archived" },
];

const STAGE_ORDER = { active: 0, retired: 1, alumni: 2, inactive: 3 };

export function rawStatus(player) {
  return String(player?.status || "active").trim().toLowerCase();
}

export function isInactiveStatus(status) {
  const value = String(status || "").trim().toLowerCase();
  return value === "inactive" || value === "archived";
}

export function stageOf(player) {
  const status = rawStatus(player);
  if (status === "alumni" || status === "graduated") return "alumni";
  if (status === "retired" || status === "withdrawn") return "retired";
  if (isInactiveStatus(status)) return "inactive";
  return "active";
}

export function stageLabel(player) {
  const stage = stageOf(player);
  return (
    LIFECYCLE_OPTIONS.find((entry) => entry.key === stage)?.label ||
    STAGES.find((entry) => entry.key === stage)?.label ||
    "Active"
  );
}

export const stageRank = (player) => STAGE_ORDER[stageOf(player)] ?? 0;

export function matchesLifecycleFilter(player, filter) {
  const key = String(filter || "all").trim().toLowerCase();
  if (!key || key === "all") return true;
  return stageOf(player) === key;
}

/** Current team sheet: active roster only. */
export function isCurrentRoster(player) {
  return stageOf(player) === "active";
}

/** Yearbook and history: active, alumni, and retired. Inactive stays off these lists. */
export function isYearbookListed(player) {
  const stage = stageOf(player);
  return stage === "active" || stage === "alumni" || stage === "retired";
}

// Active first, then retired, then alumni; names break the ties.
export const byStage = (a, b) =>
  stageRank(a) - stageRank(b) ||
  String(a?.name || "").localeCompare(String(b?.name || ""));
