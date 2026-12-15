import { useAuth } from "@/lib/AuthContext";
import { normalizeRoles } from "@/lib/permissions";

export const ACCESS_LABELS = {
  fan: "Fan",
  parent: "Parent / Guardian",
  player: "Player",
  volunteer: "Volunteer",
  coach: "Coach",
  team_admin: "Team admin",
  org_admin: "Organization admin",
  owner: "Owner",
  admin: "Admin",
};

export const STATUS_LABELS = {
  public: "Public visitor",
  pending: "Awaiting approval",
  approved: "Approved member",
  denied: "Access not approved",
};

export function useMembership() {
  const { user, isAuthenticated, isLoadingAuth } = useAuth();

  const roles = normalizeRoles(user || {});
  const isAdmin = user?.role === "admin" || roles.includes("owner") || roles.includes("admin");
  const level = isAdmin ? "org_admin" : user?.access_level || "fan";
  const status = isAdmin
    ? "approved"
    : user?.access_status || (isAuthenticated ? "pending" : "public");
  const linkedTeams = Array.isArray(user?.linked_teams) ? user.linked_teams : [];

  const isApproved = status === "approved";
  const isCoach =
    roles.includes("coach") || level === "coach" || level === "team_admin";
  // Owner / Admin / Coach can send invites and review onboarding submissions.
  const canInvite = isAdmin || isCoach;
  // Card press + photo upload: families, players, coaches — not fan/community supporters.
  const canCreateKeepsakes =
    isAdmin ||
    isCoach ||
    level === "parent" ||
    level === "player" ||
    level === "team_admin" ||
    level === "org_admin";
  const isFan = isApproved && !canCreateKeepsakes;

  // Team-only content: admins, or an approved member linked to that team.
  const canViewTeam = (teamId) =>
    !!teamId && (isAdmin || linkedTeams.includes("program") || (isApproved && linkedTeams.includes(teamId)));

  const canInviteForTeam = (teamId) => {
    if (!canInvite) return false;
    if (isAdmin || linkedTeams.includes("program")) return true;
    if (!teamId) return true;
    return linkedTeams.includes(teamId);
  };

  return {
    user,
    isAuthenticated,
    isLoadingAuth,
    isAdmin,
    isCoach,
    canInvite,
    canInviteForTeam,
    isApproved,
    isFan,
    canCreateKeepsakes,
    status,
    level,
    roles,
    linkedTeams,
    canViewTeam,
  };
}
