import { useMembership } from "@/hooks/useMembership";
import { useViewAs } from "@/hooks/useViewAs";

// The club logo behaves as a contextual Home button. Administrators land in the
// club experience they are previewing — club home by default, never the office.
export function useHomePath() {
  const { isAuthenticated, isAdmin, level } = useMembership();
  const { option } = useViewAs();

  if (!isAuthenticated) return "/";
  if (isAdmin) return option.key === "admin" ? "/" : option.home;

  const isCoach = level === "coach" || level === "team_admin";
  if (isCoach) return "/coach";

  return "/dashboard";
}