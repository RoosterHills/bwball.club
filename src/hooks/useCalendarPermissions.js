import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useMembership } from "@/hooks/useMembership";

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

  const isStaffRole =
    membership.isAdmin ||
    (membership.isApproved && ["coach", "team_admin", "org_admin"].includes(membership.level));

  const hasPerm = (flag, teamId = "") => {
    if (membership.isAdmin) return true;
    if (perms.some((p) => p[flag] && (p.scope === "program" || !teamId || p.scope === teamId))) {
      return true;
    }
    // Coaches and team admins can manage events & Meet links for their linked teams
    if (isStaffRole && (flag === "can_create_events" || flag === "can_generate_meet")) {
      if (!teamId) return true;
      return (membership.linkedTeams || []).includes(teamId) || membership.level === "org_admin";
    }
    return false;
  };

  return {
    loading,
    perms,
    canCreateEvents: (teamId = "") => hasPerm("can_create_events", teamId),
    canGenerateMeet: (teamId = "") => hasPerm("can_generate_meet", teamId),
    canSendEmails: (teamId = "") => hasPerm("can_send_emails", teamId),
  };
}
