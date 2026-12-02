// An athlete is never deleted — they move through three career stages, and every
// listing on the platform reads the stage from here. Older records still carry
// the original statuses (inactive, withdrawn, graduated), so they map onto the
// same three stages and keep their history.
export const STAGES = [
  {
    key: "active",
    label: "Active",
    blurb: "Current rosters, leaderboards and card builder first.",
  },
  {
    key: "retired",
    label: "Retired",
    blurb: "Left the club before graduating. Stats, photos and cards are kept.",
  },
  {
    key: "alumni",
    label: "Alumni",
    blurb: "Completed their time with the club. A permanent part of the record.",
  },
];

const STAGE_ORDER = { active: 0, retired: 1, alumni: 2 };

export function stageOf(player) {
  const status = String(player?.status || "active");
  if (status === "alumni" || status === "graduated") return "alumni";
  if (status === "retired" || status === "inactive" || status === "withdrawn") return "retired";
  return "active";
}

export function stageLabel(player) {
  const stage = stageOf(player);
  return STAGES.find((entry) => entry.key === stage)?.label || "Active";
}

export const stageRank = (player) => STAGE_ORDER[stageOf(player)] ?? 0;

// Active first, then retired, then alumni; names break the ties.
export const byStage = (a, b) =>
  stageRank(a) - stageRank(b) ||
  String(a?.name || "").localeCompare(String(b?.name || ""));