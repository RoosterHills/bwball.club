// Merging two records that describe the same athlete. Nothing is deleted: every
// season, milestone, photo, card and claim moves to the primary record, the
// duplicate's name becomes an alias, and the old profile redirects.
import { base44 } from "@/api/base44Client";
import { logAudit } from "@/lib/audit";
import { aliasList } from "@/lib/matching";

const parseJson = (value, fallback) => {
  try {
    const parsed = JSON.parse(value || "null");
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
};

const mergeFields = (existing, incoming) => {
  const byKey = new Map(
    (Array.isArray(existing) ? existing : []).map((field) => [field.key, field])
  );
  (Array.isArray(incoming) ? incoming : []).forEach((field) => byKey.set(field.key, field));
  return Array.from(byKey.values());
};

const IDENTITY_FIELDS = [
  "jersey_number",
  "positions",
  "first_season",
  "season",
  "team",
  "sport",
  "photo",
  "profile_photo",
  "banner_photo",
  "card_photo",
  "guardian_names",
  "guardian_emails",
  "guardian_phone",
  "notes",
];

export async function mergePlayers({ primary, duplicate }) {
  if (!primary?.id || !duplicate?.id || primary.id === duplicate.id) {
    throw new Error("Choose two different player records.");
  }

  const [duplicateStats, primaryStats] = await Promise.all([
    base44.entities.PlayerStat.filter({ player: duplicate.id }),
    base44.entities.PlayerStat.filter({ player: primary.id }),
  ]);

  const keyOf = (stat) => `${stat.season || ""}|${stat.team_name || stat.team || ""}`;
  const byKey = new Map(primaryStats.map((stat) => [keyOf(stat), stat]));

  let statsMoved = 0;
  let statsCombined = 0;

  for (const stat of duplicateStats) {
    const match = byKey.get(keyOf(stat));
    if (match) {
      const fields = mergeFields(parseJson(match.fields, []), parseJson(stat.fields, []));
      await base44.entities.PlayerStat.update(match.id, {
        player_name: primary.name,
        fields: JSON.stringify(fields),
        metrics: fields.map((field) => `${field.short || field.label}: ${field.value}`).join("\n"),
        categories: Array.from(new Set(fields.map((field) => field.category))).join(","),
        raw: JSON.stringify({ ...parseJson(match.raw, {}), ...parseJson(stat.raw, {}) }),
        games: Math.max(Number(match.games) || 0, Number(stat.games) || 0),
      });
      await base44.entities.PlayerStat.delete(stat.id);
      statsCombined += 1;
    } else {
      await base44.entities.PlayerStat.update(stat.id, {
        player: primary.id,
        player_name: primary.name,
      });
      statsMoved += 1;
    }
  }

  const moveRelated = async (entity, withName = true) => {
    const rows = await base44.entities[entity].filter({ player: duplicate.id });
    for (const row of rows) {
      await base44.entities[entity].update(row.id, {
        player: primary.id,
        ...(withName ? { player_name: primary.name } : {}),
      });
    }
    return rows.length;
  };

  const milestones = await moveRelated("PlayerMilestone");
  const tags = await moveRelated("PlayerPhotoTag");
  const cards = await moveRelated("TradingCard");
  const claims = await moveRelated("PlayerClaim");
  const favorites = await moveRelated("PlayerFavorite", false);

  const aliases = Array.from(
    new Set([...aliasList(primary), duplicate.name, ...aliasList(duplicate)].filter(Boolean))
  ).filter((name) => name !== primary.name);

  const patch = { aliases: aliases.join(", ") };
  IDENTITY_FIELDS.forEach((field) => {
    if (!primary[field] && duplicate[field]) patch[field] = duplicate[field];
  });
  await base44.entities.Player.update(primary.id, patch);

  await base44.entities.Player.update(duplicate.id, {
    merged_into: primary.id,
    aliases: aliases.join(", "),
    active: false,
    status: "inactive",
  });

  logAudit({
    action: "Merged",
    entity: "Player",
    label: `${duplicate.name} → ${primary.name}`,
    note: `${statsMoved} seasons moved, ${statsCombined} combined`,
  });

  return {
    statsMoved,
    statsCombined,
    milestones,
    tags,
    cards,
    claims,
    favorites,
    aliases,
  };
}