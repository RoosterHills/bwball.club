// Player matching for the Stats Vault. Nothing is ever merged automatically:
// every suggestion is a proposal the admin confirms, row by row.
import { normalizeName } from "./importers";

const levenshtein = (a, b) => {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const current = [i];
    for (let j = 1; j <= b.length; j += 1) {
      current[j] = Math.min(
        previous[j] + 1,
        current[j - 1] + 1,
        previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
    }
    previous = current;
  }
  return previous[b.length];
};

export function nameScore(a, b) {
  const left = normalizeName(a);
  const right = normalizeName(b);
  if (!left || !right) return 0;
  if (left === right) return 1;

  const leftParts = left.split(" ").filter(Boolean);
  const rightParts = right.split(" ").filter(Boolean);
  const sameSet =
    leftParts.length === rightParts.length && leftParts.every((part) => rightParts.includes(part));
  if (sameSet) return 0.96;

  const leftLast = leftParts[leftParts.length - 1];
  const rightLast = rightParts[rightParts.length - 1];
  if (leftParts.length > 1 && rightParts.length > 1 && leftLast === rightLast) {
    if (leftParts[0][0] === rightParts[0][0]) return 0.92;
    return 0.82;
  }
  if (left.includes(right) || right.includes(left)) return 0.8;

  const distance = levenshtein(left, right);
  return Math.max(0, 1 - distance / Math.max(left.length, right.length)) * 0.85;
}

export const aliasList = (player) =>
  String(player?.aliases || "")
    .split(",")
    .map((alias) => alias.trim())
    .filter(Boolean);

// A merged duplicate never competes for a match again; its names live on the
// primary record as aliases, and those aliases score like the real name.
export function suggestMatches(name, players = [], limit = 4) {
  return players
    .filter((player) => !player.merged_into)
    .map((player) => {
      const candidates = [player.name, ...aliasList(player)];
      let best = { score: 0, matchedName: player.name };
      candidates.forEach((candidate) => {
        const score = nameScore(name, candidate);
        if (score > best.score) best = { score, matchedName: candidate };
      });
      return { player, score: best.score, matchedName: best.matchedName };
    })
    .filter((entry) => entry.score >= 0.55)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((entry) => ({ ...entry, confidence: Math.round(entry.score * 100) }));
}

export const confidenceLabel = (confidence) => {
  if (confidence >= 99) return "Exact";
  if (confidence >= 88) return "Strong";
  if (confidence >= 72) return "Likely";
  return "Possible";
};

// The first suggestion drives the default resolution, but it stays a proposal.
export function resolveRow(name, players) {
  const suggestions = suggestMatches(name, players);
  const best = suggestions[0] || null;
  return {
    suggestions,
    mode: best && best.confidence >= 99 ? "match" : best ? "review" : "create",
    playerId: best && best.confidence >= 99 ? best.player.id : "",
  };
}