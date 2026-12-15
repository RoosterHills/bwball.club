import { Link } from "react-router-dom";
import { ClipboardList, LayoutDashboard, Shield, Users } from "lucide-react";

/**
 * Coach / staff shortcuts — only rendered for coach, admin, or invite-capable roles
 * so parents never feel like they walked into an admin portal.
 */
export default function CoachToolsBar({ isAdmin, isCoach, canInvite }) {
  if (!isAdmin && !isCoach && !canInvite) return null;

  const links = [
    isAdmin
      ? { to: "/admin", label: "Command center", icon: Shield }
      : { to: "/coach", label: "Coaching tools", icon: LayoutDashboard },
    canInvite ? { to: "/invite", label: "Invite family", icon: Users } : null,
    { to: "/enrollment", label: "Enrollment", icon: ClipboardList },
  ].filter(Boolean);

  return (
    <section className="border-b border-border bg-secondary/50">
      <div className="shell flex flex-wrap items-center gap-3 py-3.5">
        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
          Coach / staff tools
        </p>
        <div className="flex flex-wrap gap-2">
          {links.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className="inline-flex items-center gap-1.5 border border-border bg-card px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-foreground/70 transition-colors hover:border-accent hover:text-accent"
              >
                <Icon className="h-3 w-3" strokeWidth={1.8} />
                {item.label}
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
