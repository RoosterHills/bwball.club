import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "@/lib/AuthContext";
import { useMembership } from "@/hooks/useMembership";

// Team command / invite workspace access: owners, admins, and coaches.
export default function CoachGate() {
  const { isLoadingAuth, authChecked } = useAuth();
  const { isAuthenticated, isAdmin, isCoach, canInvite, level, roles } = useMembership();

  if (isLoadingAuth || !authChecked) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-border border-t-accent" />
      </div>
    );
  }

  if (!isAuthenticated) return <Navigate to="/login" replace />;

  const staffOk =
    isAdmin ||
    isCoach ||
    canInvite ||
    roles.includes("owner") ||
    level === "coach" ||
    level === "team_admin";

  if (!staffOk) {
    return (
      <div className="shell py-16">
        <div className="mx-auto max-w-lg border border-border bg-card p-8 text-center">
          <p className="eyebrow text-accent">Restricted</p>
          <h1 className="display mt-3 text-2xl">Coaching staff only</h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            This dashboard is the team command room for coaches and team administrators. Ask an
            administrator to update your member level if you coach a team.
          </p>
        </div>
      </div>
    );
  }

  return <Outlet />;
}
