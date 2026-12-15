import { useEffect, useMemo, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useMembership } from "@/hooks/useMembership";
import { canDeleteTradingCard, normalizeRoles, normalizeTeamIds } from "@/lib/permissions";

const rows = (res) => (Array.isArray(res) ? res : res?.items ?? []);

/** Owner / admin / coach access for deleting trading cards (unions User + UserPermission). */
export function useCardDeleteAccess() {
  const membership = useMembership();
  const [perms, setPerms] = useState([]);

  const email = String(membership.user?.email || "").toLowerCase();

  useEffect(() => {
    if (!email || (!membership.isAdmin && !membership.isCoach && !membership.canInvite)) {
      setPerms([]);
      return undefined;
    }
    let alive = true;
    base44.entities.UserPermission.filter({ tenant_slug: "bwball", user_email: email })
      .then((res) => {
        if (alive) setPerms(rows(res));
      })
      .catch(() => {
        if (alive) setPerms([]);
      });
    return () => {
      alive = false;
    };
  }, [email, membership.isAdmin, membership.isCoach, membership.canInvite]);

  const roles = useMemo(() => {
    const set = new Set(membership.roles || []);
    perms.forEach((p) => normalizeRoles(p).forEach((r) => set.add(r)));
    return [...set];
  }, [membership.roles, perms]);

  const teamIds = useMemo(() => {
    const set = new Set(membership.linkedTeams || []);
    perms.forEach((p) => normalizeTeamIds(p).forEach((id) => set.add(id)));
    return [...set];
  }, [membership.linkedTeams, perms]);

  const ctx = useMemo(
    () => ({
      roles,
      teamIds,
      isAdmin: membership.isAdmin,
      isCoach: membership.isCoach || roles.includes("coach"),
    }),
    [roles, teamIds, membership.isAdmin, membership.isCoach]
  );

  const canDeleteCard = (card, player = null) => canDeleteTradingCard(ctx, card, player);

  return { canDeleteCard, roles, teamIds, ctx };
}
