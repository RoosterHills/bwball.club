import { base44 } from "@/api/base44Client";
import { appendProgramAudit } from "@/lib/onboarding";
import { rawStatus } from "@/lib/playerStatus";

const CANONICAL = new Set(["active", "alumni", "retired", "inactive"]);

/**
 * Move a player between program statuses. Stats, photos, and cards stay put.
 * Writes ProgramAuditLog action update_player_lifecycle.
 */
export async function savePlayerLifecycle(player, nextStatus) {
  const next = String(nextStatus || "").trim().toLowerCase();
  if (!CANONICAL.has(next)) {
    throw new Error("Unknown player status");
  }
  const previous = rawStatus(player);
  if (previous === next) return { previous, next };

  await base44.entities.Player.update(player.id, {
    status: next,
    active: next === "active",
  });

  await appendProgramAudit({
    action: "update_player_lifecycle",
    player_id: player.id,
    player_name: player.name || "",
    notes: `Old status: ${previous}. New status: ${next}.`,
  });

  return { previous, next };
}
