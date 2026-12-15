import { useEffect, useMemo, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useMembership } from "@/hooks/useMembership";
import { canManageEvent, normalizeRoles, normalizeTeamIds } from "@/lib/permissions";
import { parseMeta } from "@/lib/calendarUtils";

const rows = (res) => (Array.isArray(res) ? res : res?.items ?? []);

export function useCalendarPermissions(tenantSlug = "bwball") {
  const membership = useMembership();
  const [perms, setPerms] = useState([]);
  const [loading, setLoading] = useState(false);

  const email = String(membership.user?.email || "").toLowerCase();

  useEffect(() => {
    if (!email) {
      setPerms([]);
      return undefined;
    }
    let alive = true;
    setLoading(true);
    base44.entities.UserPermission.filter({ tenant_slug: tenantSlug, user_email: email })
      .then((res) => {
        if (alive) setPerms(rows(res));
      })
      .catch(() => {
        if (alive) setPerms([]);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [tenantSlug, email]);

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

  const isOrgAdmin =
    membership.isAdmin || roles.includes("owner") || roles.includes("admin");
  const isCoach = roles.includes("coach");
  const hasProgramScope = isOrgAdmin || teamIds.includes("program");

  const hasPerm = (flag, teamId = "") => {
    if (isOrgAdmin) return true;
    const matched = perms.some((p) => {
      const pRoles = normalizeRoles(p);
      const pTeams = normalizeTeamIds(p);
      if (pRoles.includes("owner") || pRoles.includes("admin")) return true;
      const inScope = !teamId || pTeams.includes("program") || pTeams.includes(teamId);
      if (!inScope) return false;
      return Boolean(p[flag] || pRoles.includes("coach"));
    });
    if (matched) return true;
    if (isCoach && membership.isApproved) {
      if (!teamId) return true;
      return teamIds.includes("program") || teamIds.includes(teamId);
    }
    return false;
  };

  // Union calendar visibility across ALL of a user's roles and team_ids:
  // e.g., ["coach", "parent"] sees staff_only for coached teams AND team_member for kids' teams.
  const canViewEvent = (event) => {
    const scope = event?.visibility_scope || "public";
    if (scope === "public") return true;
    if (isOrgAdmin) return true;
    if (!membership.isApproved && !perms.length) return false;

    const meta = parseMeta(event.metadata);
    const evTeam = meta.team_id || event.team || "";

    if (scope === "admin_only") return isOrgAdmin;

    if (scope === "staff_only") {
      if (!isCoach) return false;
      if (!evTeam || hasProgramScope) return true;
      return teamIds.includes(evTeam);
    }

    if (scope === "team_member") {
      if (!evTeam || hasProgramScope) return true;
      return teamIds.includes(evTeam);
    }

    return true;
  };

  const allowedTeams = (allTeams = []) => {
    if (hasProgramScope) return allTeams;
    return allTeams.filter((t) => teamIds.includes(t.id));
  };

  const manageCtx = {
    isAdmin: membership.isAdmin || isOrgAdmin,
    isCoach,
    roles,
    teamIds,
    level: membership.level,
  };

  return {
    loading,
    perms,
    roles,
    teamIds,
    isOrgAdmin,
    hasProgramScope,
    allowedTeams,
    canViewEvent,
    canCreateEvents: (teamId = "") => hasPerm("can_create_events", teamId),
    canGenerateMeet: (teamId = "") => hasPerm("can_generate_meet", teamId),
    canSendEmails: (teamId = "") => hasPerm("can_send_emails", teamId),
    canCancelOrDeleteEvent: (event) => canManageEvent(manageCtx, event || {}),
  };
}
