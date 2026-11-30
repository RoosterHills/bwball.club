import { useMembership } from "@/hooks/useMembership";

// The club logo behaves as a contextual Home button: admins land in the
// Command Center, coaches in their team, everyone else in their family club view.
export function useHomePath() {
  const { isAuthenticated, isAdmin, level, linkedTeams } = useMembership();

  if (!isAuthenticated) return "/";
  if (isAdmin) return "/admin";

  const isCoach = level === "coach" || level === "team_admin";
  if (isCoach && linkedTeams.length > 0) return `/teams/${linkedTeams[0]}`;

  return "/dashboard";
}